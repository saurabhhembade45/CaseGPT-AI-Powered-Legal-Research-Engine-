import { useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Bookmark,
  ChevronRight,
  FileChartColumn,
  Files,
  History,
  LogOut,
  MessageSquare,
  PanelLeft,
  Plus,
  Scale,
  Search,
  X,
} from "lucide-react";
import { request } from "../api";
import { useUsage } from "../useUsage";
import { PlanSummary, UsagePage } from "../Usage";
import { routes, useAction, useList, WorkspaceContext } from "./data";
import Assistant from "./Assistant";
import { Feedback, ListState } from "./Shared";
import { LegalSearch, Library } from "./Research";
import { Documents, Reports, Saved } from "./Collections";
import "./Workspace.css";

const navItems = [
  ["workspace", MessageSquare],
  ["search", Search],
  ["library", BookOpen],
  ["documents", Files],
  ["reports", FileChartColumn],
  ["bookmarks", Bookmark],
];
const parent = {
  judgments: "search",
  provisions: "search",
  summarize: "library",
  compare: "library",
};
const narrow = window.matchMedia("(max-width:900px)");

export default function Workspace({ page, session, toggle, brand, logout }) {
  const usageState = useUsage(session.accessToken, page === "usage");
  const { retry } = usageState;
  const api = useCallback(
    async (path, options = {}) => {
      try {
        return await request(path, { ...options, token: session.accessToken });
      } finally {
        if (
          options.body ||
          path.startsWith("search/") ||
          path === "legal/documents"
        )
          retry();
      }
    },
    [session.accessToken, retry],
  );
  const bookmarks = useList(api, "bookmarks");
  const threads = useList(api, "conversations");
  const opening = useAction();
  const [initial, reset] = useState({ messages: [], version: 0 });
  const [thread, onThread] = useState(null);
  const [attachment, setAttachment] = useState(null);
  const [mobile, setMobile] = useState(narrow.matches);
  const [menu, setMenu] = useState(false);
  const [collapsed, fold] = useState(false);
  const hidden = mobile ? !menu : collapsed;
  const panelButton = useRef(null);
  const closeButton = useRef(null);
  const account = session.user;
  const current = parent[page] || page;
  function closeMenu() {
    setMenu(false);
    if (mobile)
      requestAnimationFrame(() =>
        panelButton.current?.focus({ preventScroll: true }),
      );
  }
  useEffect(() => {
    function resize() {
      setMobile(narrow.matches);
      setMenu(false);
    }
    narrow.addEventListener("change", resize);
    return () => narrow.removeEventListener("change", resize);
  }, []);
  useEffect(() => {
    if (!menu) return;
    closeButton.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [menu]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    const close = () => setMenu(false);
    window.addEventListener("hashchange", close);
    return () => window.removeEventListener("hashchange", close);
  }, [page]);

  function replaceChat(conversation = { messages: [] }, doc = null) {
    reset((prev) => ({ ...conversation, version: prev.version + 1 }));
    onThread(conversation.id || null);
    setAttachment(doc);
  }
  function start(conversation, doc) {
    replaceChat(conversation, doc);
    closeMenu();
    window.location.assign("#workspace");
    window.scrollTo({ top: 0, behavior: "instant" });
    requestAnimationFrame(() =>
      document
        .querySelector(".composer textarea")
        ?.focus({ preventScroll: true }),
    );
  }
  function openThread(id) {
    closeMenu();
    opening.run("Loading research…", async () =>
      start(await api("conversations/" + id)),
    );
  }
  const context = {
    api,
    usage: usageState.usage,
    threads,
    bookmarks,
    openThread,
    attach: (doc) => start(undefined, doc),
    detach: (doc) => {
      if (attachment?.id === doc.id) replaceChat();
    },
    forget: (id) => {
      if (thread === id) replaceChat();
    },
  };
  return (
    <WorkspaceContext.Provider value={context}>
      <div
        className={"workspace" + (hidden ? " collapsed" : "")}
        onKeyDown={(e) => {
          if (e.key === "Escape" && menu) closeMenu();
        }}
      >
        {menu && (
          <button
            className="scrim"
            tabIndex={-1}
            aria-label="Dismiss menu"
            onClick={closeMenu}
          />
        )}
        <aside
          id="workspace-menu"
          inert={hidden}
          aria-label="Research navigation"
        >
          <div className="side-brand">
            {brand}
            {mobile && (
              <button
                ref={closeButton}
                onClick={closeMenu}
                aria-label="Close menu"
              >
                <X />
              </button>
            )}
          </div>
          <button className="new-research" onClick={() => start()}>
            <Plus />
            New Research
          </button>
          <div className="side-links" role="navigation" aria-label="Workspace">
            {navItems.map(([id, Icon]) => (
              <a
                href={"#" + id}
                onClick={closeMenu}
                key={id}
                aria-current={current === id ? "page" : undefined}
              >
                <Icon />
                {routes[id]}
              </a>
            ))}
          </div>
          <a className="history-link" href="#history" onClick={closeMenu}>
            <History />
            Recent research
            <ChevronRight />
          </a>
          <div className="recent">
            <ListState list={threads} />
            {threads.data?.slice(0, 5).map((t) => (
              <button
                onClick={() => openThread(t.id)}
                key={t.id}
                disabled={!!opening.pending}
                title={t.title}
                className={thread === t.id ? "selected" : ""}
              >
                {t.title}
              </button>
            ))}
            {threads.data?.length === 0 && (
              <span>Your chats will appear here.</span>
            )}
          </div>
          <PlanSummary state={usageState} onView={closeMenu} />
          <button className="sign-out" onClick={logout}>
            <LogOut />
            Sign out
          </button>
        </aside>
        <div className="desk" inert={mobile && menu}>
          <div className="toolbar">
            <button
              ref={panelButton}
              aria-label="Toggle sidebar"
              aria-controls="workspace-menu"
              aria-expanded={!hidden}
              onClick={() => (mobile ? setMenu(true) : fold(!collapsed))}
            >
              <PanelLeft />
            </button>
            <span className="crumb">
              Workspace <ChevronRight />
            </span>
            <b>{routes[current === "search" ? "search" : page]}</b>
            <div className="profile">
              {toggle}
              <span className="avatar">
                {account.name.trim().slice(0, 1).toUpperCase()}
              </span>
              <b>{account.name}</b>
            </div>
          </div>
          <div className="open-status">
            <Feedback action={opening} />
          </div>
          <main
            className="work-page research-home"
            hidden={page !== "workspace"}
          >
            <div className="masthead">
              <span>
                <Scale />
              </span>
              <div>
                <h2>AI Legal Assistant</h2>
                <p>
                  Research Indian law, explore judgments and review documents.
                </p>
              </div>
            </div>
            <Assistant
              key={initial.version}
              initial={initial}
              onThread={onThread}
              attachment={attachment}
              setAttachment={setAttachment}
              visible={page === "workspace"}
            />
          </main>
          {page === "usage" ? (
            <UsagePage state={usageState} />
          ) : (
            page !== "workspace" && (
              <main className="work-page" key={page}>
                {current === "search" && <LegalSearch page={page} />}
                {current === "library" && <Library page={page} />}
                {page === "documents" && <Documents />}
                {page === "reports" && <Reports />}
                {page === "bookmarks" && <Saved />}
                {page === "history" && <Saved history />}
              </main>
            )
          )}
        </div>
      </div>
    </WorkspaceContext.Provider>
  );
}
