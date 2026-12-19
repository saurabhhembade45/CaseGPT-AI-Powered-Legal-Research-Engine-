import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  Columns2,
  FileChartColumn,
  FileText,
  Landmark,
  MessagesSquare,
  Network,
  X,
} from "lucide-react";
import { useAction, useWorkspace } from "./data";
import { Feedback, Limit, Result, Upload } from "./Shared";

const tools = [
  ["judgments", Landmark, "Find judgments", "Search similar cases"],
  ["provisions", BookOpen, "Analyze provisions", "Identify relevant sections"],
  ["summarize", FileText, "Summarize a document", "Review an act or ruling"],
  ["compare", Columns2, "Compare judgments", "Contrast two decisions"],
  ["documents", MessagesSquare, "Ask a PDF", "Query a private document"],
  [
    "reports",
    FileChartColumn,
    "Create a report",
    "Organize findings and sources",
  ],
];
const suggestions = [
  "What makes a contract enforceable under the Indian Contract Act, 1872?",
  "When can a court set aside an arbitral award under Section 34?",
  "What remedies are available for breach of a sale agreement?",
];

export default function Assistant({
  initial,
  visible,
  onThread,
  attachment,
  setAttachment,
}) {
  const { api, threads, usage } = useWorkspace();
  const [question, setQuestion] = useState("");
  const [chat, setChat] = useState(initial);
  const action = useAction();
  const input = useRef(null);
  const disabled = !!action.pending;
  const lastQuestion = useRef(null);
  useEffect(() => {
    if (visible && chat.messages.length > 2) {
      lastQuestion.current?.scrollIntoView({
        block: "start",
        behavior: "instant",
      });
    }
  }, [visible, chat.messages.length]);
  function insert(text) {
    setQuestion(text);
    action.clear();
    input.current.focus();
  }
  function attach(doc) {
    if (doc && doc.status !== "READY") return;
    if (!input.current) return;
    setAttachment(doc);
    setChat({ messages: [] });
    onThread(null);
    requestAnimationFrame(() => input.current?.focus());
  }

  function submit(e) {
    e.preventDefault();
    if (!question.trim() || disabled) return;
    const body = { question: question.trim() };
    action.run(
      attachment ? "Reading your PDF…" : "Researching your question…",
      async () => {
        let thread = chat;
        let pair;
        if (attachment) {
          const answer = await api("documents/" + attachment.id + "/ask", {
            body,
          });
          pair = [
            { role: "USER", content: body.question },
            {
              role: "ASSISTANT",
              content: answer.answer,
              citations: answer.citations,
            },
          ];
        } else {
          if (!thread.id) {
            const created = await api("conversations", {
              body: { title: body.question.slice(0, 100) },
            });
            thread = { id: created.id, messages: [] };
            if (input.current) onThread(created.id);
            setChat(thread);
            threads.reload();
          }
          const result = await api(
            "conversations/" + thread.id + "/agent-chat",
            { body },
          );
          pair = [result.userMessage, result.assistantMessage];
          threads.reload();
        }
        setChat({ ...thread, messages: [...thread.messages, ...pair] });
        setQuestion("");
      },
    );
  }
  const messages = chat.messages;
  return (
    <div className="assistant" hidden={!visible}>
      <form className="composer" onSubmit={submit}>
        {attachment && (
          <div className="attachment">
            <FileText />
            <span>{attachment.originalName}</span>
            <button
              type="button"
              aria-label="Detach PDF"
              disabled={disabled}
              onClick={() => {
                attach(null);
                setQuestion("");
                action.clear();
              }}
            >
              <X />
            </button>
          </div>
        )}
        <textarea
          ref={input}
          aria-label="Legal question"
          rows={3}
          maxLength={1000}
          disabled={disabled}
          required
          placeholder={
            attachment
              ? "Ask a question about this PDF…"
              : "Ask a legal question or describe your case…"
          }
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !e.shiftKey &&
              !e.nativeEvent.isComposing
            ) {
              e.preventDefault();
              e.currentTarget.form.requestSubmit();
            }
          }}
        />
        <div className="composer-actions">
          <Upload compact action={action} onUploaded={attach} />
          <span>
            <Network />
            {attachment ? "PDF Q&A" : "Multi-Agent AI"}
          </span>
          <button
            className="btn"
            aria-label="Submit question"
            disabled={disabled || !question.trim()}
          >
            <ArrowUp />
          </button>
        </div>
      </form>
      <Feedback action={action} />
      {attachment && (
        <small className="privacy">
          Saved in My Documents. Questions here use only this PDF and stay out
          of research history.
        </small>
      )}
      {usage && <Limit feature={attachment ? "documentQA" : "research"} />}
      {messages.length > 0 ? (
        <div className="chat-log">
          {messages.map((m, i) =>
            m.role === "USER" ? (
              <h3
                ref={i === messages.length - 2 ? lastQuestion : null}
                className="asked"
                key={m.id || i}
              >
                {m.content}
              </h3>
            ) : (
              <Result
                key={m.id || i}
                privatePDF={!!attachment}
                data={
                  m.agentMetadata?.structuredResult ?? { answer: m.content }
                }
                citations={m.citations}
              />
            ),
          )}
        </div>
      ) : (
        !attachment && (
          <>
            <h3 className="section-heading">Research tools</h3>
            <div className="tools">
              {tools.map(([id, Icon, title, detail]) => (
                <a key={id} href={"#" + id}>
                  <span className="tool-symbol">
                    <Icon />
                  </span>
                  <span>
                    <b>{title}</b>
                    <small>{detail}</small>
                  </span>
                  <ChevronRight />
                </a>
              ))}
            </div>
            <h3 className="section-heading">Suggested questions</h3>
            <div className="suggestions">
              {suggestions.map((text) => (
                <button
                  key={text}
                  disabled={disabled}
                  onClick={() => insert(text)}
                >
                  {text}
                  <ArrowUpRight />
                </button>
              ))}
            </div>
          </>
        )
      )}
    </div>
  );
}
