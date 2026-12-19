import { useCallback, useEffect, useState } from "react";

const pageSize = 20;

function requestPage(state, page, scroll = false) {
  return { ...state, request: { page, scroll }, failure: null };
}

export function usePages(
  api,
  path,
  { append = false, enabled = true, onPage } = {},
) {
  const [state, set] = useState(() => requestPage({ data: null }, 1));
  const { request, pagination, failure, data } = state;

  useEffect(() => {
    if (!request || !enabled) return;
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(async () => {
      try {
        const { data: rows, pagination: meta } = await api(path, {
          page: request.page,
          limit: pageSize,
          signal,
        });
        if (signal.aborted) return;
        // A deletion in another tab may have removed the requested page.
        const last = Math.max(1, meta.totalPages);
        if (request.page > last) {
          set((prev) => requestPage(prev, last, request.scroll));
          return;
        }
        onPage?.(rows);
        set((prev) => {
          if (prev.request !== request) return prev;
          const prefix =
            append && request.page > 1
              ? prev.data.slice(0, (request.page - 1) * pageSize)
              : [];
          const seen = new Set(prefix.map((row) => row.id));
          return {
            data: prefix.concat(rows.filter((row) => !seen.has(row.id))),
            pagination: meta,
            scroll: request.scroll,
          };
        });
      } catch (error) {
        if (!signal.aborted)
          set((prev) =>
            prev.request !== request
              ? prev
              : {
                  ...prev,
                  request: null,
                  failure: { ...request, message: error.message },
                },
          );
      }
    }, 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [api, path, request, enabled, append, onPage]);

  function go(page) {
    set((prev) =>
      prev.request || page === prev.pagination?.page
        ? prev
        : requestPage(prev, page, !append),
    );
  }

  function remove(id) {
    set((prev) => {
      if (!prev.data?.some((item) => item.id === id)) return prev;
      const remaining = prev.data.filter((item) => item.id !== id);
      const { page, hasNextPage } = prev.pagination;
      if (append && !hasNextPage) {
        return {
          ...prev,
          data: remaining,
          pagination: { ...prev.pagination, total: remaining.length },
        };
      }
      // Refresh just the last loaded window to fill the gap left by deletion.
      const target = !remaining.length && page > 1 ? page - 1 : page;
      return requestPage({ ...prev, data: remaining }, target, target !== page);
    });
  }

  function update(record) {
    set((prev) => {
      const rows = prev.data.filter((item) => item.id !== record.id);
      // A renamed conversation is first in the API's updatedAt order.
      return {
        ...prev,
        data: append
          ? [record, ...rows]
          : prev.data.map((item) => (item.id === record.id ? record : item)),
      };
    });
  }

  return {
    data,
    pagination,
    go,
    remove,
    update,
    loading: !!request,
    scroll: state.scroll,
    error: failure?.message,
    reload: () =>
      set((prev) =>
        prev.request
          ? prev
          : requestPage(
              prev,
              prev.failure?.page ?? prev.pagination?.page ?? 1,
              prev.failure?.scroll,
            ),
      ),
    first: () => set((prev) => requestPage(prev, 1)),
  };
}

// Save buttons share only the IDs seen in this session, never a full library fetch.
export function useBookmarks(api, active) {
  const [needed, setNeeded] = useState(false);
  const ensure = useCallback(() => setNeeded(true), []);
  const [known, setKnown] = useState(() => new Set());
  const remember = useCallback((rows) => {
    setKnown(
      (prev) => new Set([...prev, ...rows.map((row) => row.documentId)]),
    );
  }, []);
  const list = usePages(api, "bookmarks", {
    enabled: active || needed,
    onPage: remember,
  });
  return {
    ...list,
    ensure,
    known,
    saved(documentId) {
      remember([{ documentId }]);
      list.first();
    },
    remove(id) {
      const docId = list.data.find((item) => item.id === id)?.documentId;
      setKnown((prev) => {
        const next = new Set(prev);
        next.delete(docId);
        return next;
      });
      list.remove(id);
    },
  };
}
