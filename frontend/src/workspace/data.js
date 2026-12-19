import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

export const WorkspaceContext = createContext(null);
export function useWorkspace() {
  return useContext(WorkspaceContext);
}

export function useList(api, path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const reload = useCallback(() => setRevision((n) => n + 1), []);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    // Schedule after mount so a cancelled render never starts a library request.
    const timer = setTimeout(async () => {
      try {
        const list = await api(path, { signal });
        if (!signal.aborted) {
          setData(list);
          setError("");
        }
      } catch (err) {
        if (!signal.aborted) setError(err.message);
      }
    }, 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [api, path, revision]);
  return { data, error, reload };
}

export function useAction() {
  const lock = useRef(false);
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  async function run(label, action) {
    if (lock.current) return;
    lock.current = true;
    setPending(label);
    setError("");
    try {
      await action();
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      lock.current = false;
      setPending("");
    }
  }
  return { run, pending, error, clear: () => setError("") };
}

export const routes = {
  workspace: "AI Legal Assistant",
  search: "Legal Search",
  judgments: "Find judgments",
  provisions: "Analyze provisions",
  library: "Legal Library",
  summarize: "Summarize a document",
  compare: "Compare judgments",
  documents: "My Documents",
  reports: "Research Reports",
  bookmarks: "Bookmarks",
  usage: "Plan and usage",
  history: "Research history",
};

export function dateLabel(value) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
