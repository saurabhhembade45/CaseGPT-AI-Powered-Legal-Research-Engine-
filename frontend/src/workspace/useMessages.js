import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

const pageSize = 30;

export function useMessages(api, initial, visible) {
  const [chat, setChat] = useState(() => ({
    ...initial,
    pendingPage: initial.id ? 1 : null,
  }));
  const { id, messages, pagination, pendingPage, failure } = chat;
  const log = useRef(null);
  const anchor = useRef(null);
  const last = messages.at(-1);
  const hasMore = pagination?.hasNextPage;

  const loadOlder = useCallback(() => {
    setChat((prev) => {
      if (prev.pendingPage || !prev.pagination?.hasNextPage) return prev;
      // Newly sent pairs shift the API's newest-first page boundaries.
      const next = Math.max(
        prev.pagination.page + 1,
        Math.floor(prev.messages.length / pageSize) + 1,
      );
      return { ...prev, pendingPage: next, failure: null };
    });
  }, []);

  function retry() {
    setChat((prev) =>
      prev.failure
        ? {
            ...prev,
            pendingPage: prev.failure.page,
            failure: null,
          }
        : prev,
    );
  }

  useEffect(() => {
    if (!visible || !id || !pendingPage) return;
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(async () => {
      try {
        const { data, pagination } = await api(
          "conversations/" + id + "/messages",
          {
            page: pendingPage,
            limit: pageSize,
            signal,
          },
        );
        if (signal.aborted) return;
        const first = log.current?.firstElementChild;
        if (first)
          anchor.current = { first, top: first.getBoundingClientRect().top };
        setChat((prev) => {
          if (prev.id !== id) return prev;
          const seen = new Set(prev.messages.map((message) => message.id));
          // Each page arrives in chronological order, starting with the latest page.
          const older = data.filter((message) => !seen.has(message.id));
          return {
            ...prev,
            messages: [...older, ...prev.messages],
            pagination,
            pendingPage: null,
          };
        });
      } catch (error) {
        if (!signal.aborted)
          setChat((prev) => ({
            ...prev,
            pendingPage: null,
            failure: { message: error.message, page: pendingPage },
          }));
      }
    }, 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [visible, id, pendingPage, api]);

  useLayoutEffect(() => {
    const saved = anchor.current;
    anchor.current = null;
    if (visible && saved?.first.isConnected) {
      window.scrollBy({
        top: saved.first.getBoundingClientRect().top - saved.top,
        behavior: "instant",
      });
    }
  }, [messages, visible]);

  useEffect(() => {
    if (!visible || !last || !log.current) return;
    const rows = log.current.children;
    if (rows.length <= 2) return;
    const question = rows[rows.length - 2];
    const target = question.matches(".asked")
      ? question
      : log.current.lastElementChild;
    target.scrollIntoView({ block: "start", behavior: "instant" });
  }, [last, visible]);

  useEffect(() => {
    if (!visible || !hasMore || pendingPage || failure) return;
    let previous = window.scrollY;
    function scroll() {
      const up = window.scrollY < previous;
      previous = window.scrollY;
      if (!up || !log.current || log.current.getBoundingClientRect().top < -160)
        return;
      // Focusing the composer above a long thread can scroll the window too.
      if (document.activeElement?.closest(".composer")) return;
      loadOlder();
    }
    window.addEventListener("scroll", scroll, { passive: true });
    return () => window.removeEventListener("scroll", scroll);
  }, [visible, hasMore, pendingPage, failure, loadOlder]);

  return { chat, setChat, log, hasMore, loadOlder, retry };
}
