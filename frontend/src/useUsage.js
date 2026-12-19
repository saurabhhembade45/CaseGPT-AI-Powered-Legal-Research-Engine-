import { useCallback, useEffect, useState } from "react";

export function useUsage(token, usagePage) {
  const [state, setState] = useState({});
  const [version, update] = useState(0);
  useEffect(() => {
    let controller;
    let timer;
    async function refresh() {
      clearTimeout(timer);
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      try {
        const response = await fetch("/api/usage", {
          signal,
          cache: "no-store",
          headers: { Authorization: "Bearer " + token },
        });
        const json = await response.json();
        if (!response.ok || !json.success) throw new Error();
        if (signal.aborted) return;
        setState({ usage: json.data });
        const untilReset =
          Date.parse(json.data.resetAt) - Date.parse(json.data.serverTime);
        const pending = Object.values(json.data.features).some(
          (item) => item.reserved,
        );
        timer = setTimeout(
          refresh,
          Math.min(untilReset + 500, pending ? 5000 : 60000),
        );
      } catch {
        if (!signal.aborted) {
          setState({ error: "Usage unavailable." });
          timer = setTimeout(refresh, 60000);
        }
      }
    }
    refresh();
    window.addEventListener("focus", refresh);
    return () => {
      controller?.abort();
      clearTimeout(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [token, usagePage, version]);
  const retry = useCallback(() => update((v) => v + 1), []);
  return { ...state, retry };
}
