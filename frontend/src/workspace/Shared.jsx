import { useEffect, useRef } from "react";
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  FileUp,
  LoaderCircle,
  Paperclip,
  Trash2,
} from "lucide-react";
import { useWorkspace, useAction } from "./data";
import {
  MarkdownText,
  Citation,
  CitationScope,
  SourceRow,
} from "./MarkdownText";
import { Notice } from "../Usage";

export function Feedback({ action }) {
  if (action.error)
    return (
      <div role="alert" className="feedback failure">
        {action.error}
      </div>
    );
  return action.pending ? (
    <div className="feedback" role="status">
      <LoaderCircle className="spin" />
      {action.pending}
    </div>
  ) : null;
}

export function ListState({ list, empty }) {
  if (list.error)
    return (
      <div role="alert" className="feedback failure">
        {list.error}
        <button type="button" onClick={list.reload}>
          Retry
        </button>
      </div>
    );
  if (!list.data)
    return (
      <div role="status" className="feedback">
        <LoaderCircle className="spin" />
        Loading…
      </div>
    );
  return !list.data.length && empty ? (
    <div className="empty">{empty}</div>
  ) : null;
}

export function Limit({ feature }) {
  const { usage } = useWorkspace();
  return usage ? (
    <Notice usage={usage} meter={usage.features[feature]} />
  ) : null;
}

export function PageTitle({ title, children }) {
  return (
    <div className="page-title">
      <h2>{title}</h2>
      <p>{children}</p>
    </div>
  );
}

export function Upload({
  action,
  onUploaded,
  compact = false,
  label = "Upload PDF",
}) {
  const { api, usage } = useWorkspace();
  const input = useRef(null);
  const max = usage?.pdfMaxMB;
  function choose(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    action.run("Uploading and indexing PDF…", async () => {
      if (!/\.pdf$/i.test(file.name)) throw Error("Choose a PDF file.");
      if (max && file.size > max * 1024 * 1024)
        throw Error("PDF must not exceed " + max + " MB.");
      const body = new FormData();
      body.append("file", file);
      const doc = await api("documents/upload", { body });
      onUploaded(doc);
      if (doc.status !== "READY")
        throw Error(
          doc.status === "PROCESSING"
            ? "Still processing. Check My Documents for the latest status."
            : "This PDF could not be processed. Try a text-based PDF.",
        );
    });
  }
  return (
    <>
      <input
        hidden
        type="file"
        accept="application/pdf,.pdf"
        aria-label="Choose PDF"
        ref={input}
        onChange={choose}
      />
      <button
        type="button"
        className={compact ? "attach" : "btn"}
        title={label + (max ? " (up to " + max + " MB)" : "")}
        disabled={!!action.pending}
        onClick={() => input.current.click()}
      >
        {compact ? (
          <>
            <Paperclip />
            Attach PDF
          </>
        ) : (
          <>
            <FileUp />
            {label}
          </>
        )}
      </button>
    </>
  );
}

export function Source({ url }) {
  return /^https?:\/\//i.test(url) ? (
    <a
      className="sub-action"
      href={url}
      target="_blank"
      rel="noopener noreferrer"
    >
      Open source <ArrowUpRight />
    </a>
  ) : null;
}

export function Save({ id }) {
  const { api, bookmarks } = useWorkspace();
  const action = useAction();
  const valid = /^[0-9a-f]{64}$/.test(id);
  const { ensure } = bookmarks;
  useEffect(() => {
    if (valid) ensure();
  }, [valid, ensure]);
  if (!valid) return null;
  const saved = bookmarks.known.has(id);
  if (saved)
    return (
      <a className="sub-action" href="#bookmarks">
        <BookmarkCheck />
        Saved
      </a>
    );
  return (
    <div>
      <button
        className="sub-action"
        disabled={!!action.pending}
        onClick={() =>
          action.run("Saving…", async () => {
            try {
              await api("bookmarks", { body: { documentId: id } });
            } catch (error) {
              // Previously saved items can live on a page we haven't requested.
              if (error.status !== 409) throw error;
            }
            bookmarks.saved(id);
          })
        }
      >
        <Bookmark />
        Bookmark
      </button>
      <Feedback action={action} />
    </div>
  );
}

export function Remove({ path, name, onRemoved, disabled }) {
  const { api } = useWorkspace();
  const action = useAction();
  return (
    <div>
      <button
        className="delete"
        aria-label={"Delete " + name}
        title="Delete"
        disabled={disabled || !!action.pending}
        onClick={() => {
          if (window.confirm("Delete “" + name + "”? This cannot be undone."))
            action.run("Deleting…", async () => {
              await api(path, { method: "DELETE" });
              onRemoved();
            });
        }}
      >
        <Trash2 />
      </button>
      <Feedback action={action} />
    </div>
  );
}

export function Metadata({ item }) {
  const details = [
    item.court,
    item.category,
    item.year,
    item.page_number && "Page " + item.page_number,
    item.total_pages && item.total_pages + " pages",
  ].filter(Boolean);
  return details.length > 0 ? <small>{details.join("  ·  ")}</small> : null;
}

export function DocumentsList({ items }) {
  return items.length ? (
    items.map((item, i) => (
      <article className="sheet" key={item.chunk_id || item.document_id || i}>
        <h3>{item.title}</h3>
        <Metadata item={item} />
        {item.text && <p>{item.text}</p>}
        {item.supporting_passages?.map((part) => (
          <details key={part.chunk_id}>
            <summary>Supporting passage · Page {part.page_number}</summary>
            <p>{part.text}</p>
          </details>
        ))}
        <div className="row">
          <Save id={item.document_id} />
          <Source url={item.source_url} />
        </div>
      </article>
    ))
  ) : (
    <div className="empty">
      No matches found. Try different terms or a broader search.
    </div>
  );
}

function Points({ title, items }) {
  if (!items?.length) return null;
  return (
    <>
      <h4>{title}</h4>
      <ul>
        {items.map((text, i) => (
          <li key={i}>
            <MarkdownText>{text}</MarkdownText>
          </li>
        ))}
      </ul>
    </>
  );
}

function References({ ids }) {
  return ids?.length ? (
    <div className="source-tags">
      {ids.map((id) => (
        <Citation key={id} id={id} />
      ))}
    </div>
  ) : null;
}

function Summary({ data }) {
  return (
    <>
      <h3>
        <MarkdownText inline>{data.title}</MarkdownText>
      </h3>
      <MarkdownText>{data.background}</MarkdownText>
      <Points title="Key facts" items={data.important_facts} />
      <Points title="Legal issues" items={data.legal_issues} />
      <Points title="Applicable laws" items={data.applicable_laws} />
      <h4>Reasoning</h4>
      <MarkdownText>{data.reasoning}</MarkdownText>
      <h4>Decision</h4>
      <MarkdownText>{data.decision}</MarkdownText>
      <MarkdownText>{data.conclusion}</MarkdownText>
      <References ids={data.source_ids} />
    </>
  );
}

function Comparison({ data }) {
  return (
    <>
      <Points title="Similarities" items={data.similarities} />
      <Points title="Differences" items={data.differences} />
      {data.comparison.map((point, i) => (
        <div key={i}>
          <h4>
            <MarkdownText inline>{point.parameter}</MarkdownText>
          </h4>
          <div className="comparison">
            <div>
              <b>
                <MarkdownText inline>{data.case_one_title}</MarkdownText>
              </b>
              <MarkdownText>{point.case_one}</MarkdownText>
            </div>
            <div>
              <b>
                <MarkdownText inline>{data.case_two_title}</MarkdownText>
              </b>
              <MarkdownText>{point.case_two}</MarkdownText>
            </div>
          </div>
          <References ids={point.source_ids} />
        </div>
      ))}
      <h4>Conclusion</h4>
      <MarkdownText>{data.conclusion}</MarkdownText>
    </>
  );
}

export function Result({
  data,
  citations = data.citations,
  privatePDF = false,
}) {
  return (
    <CitationScope citations={citations}>
      <article className="sheet answer">
        {data.partial_document && (
          <small>
            Based on selected passages from the document
            {data.comparison ? "s" : ""}.
          </small>
        )}
        {data.answer && <MarkdownText>{data.answer}</MarkdownText>}
        {data.cases && <DocumentsList items={data.cases} />}
        {data.summary && <Summary data={data.summary} />}
        {data.comparison && <Comparison data={data.comparison} />}
        {data.provisions?.length === 0 && (
          <p>
            No matching provisions were found. Try including the relevant Act or
            section.
          </p>
        )}
        {data.provisions?.map((p, i) => (
          <div key={i}>
            <h3>
              <MarkdownText inline>{p.act}</MarkdownText> ·{" "}
              <MarkdownText inline>{p.section}</MarkdownText>
            </h3>
            <MarkdownText>{p.explanation}</MarkdownText>
            <References ids={p.source_ids} />
          </div>
        ))}
        {data.executive_summary && (
          <>
            <h3>
              <MarkdownText inline>{data.title}</MarkdownText>
            </h3>
            <MarkdownText>{data.executive_summary}</MarkdownText>
            {data.findings.map((f, i) => (
              <div key={i}>
                <h4>
                  <MarkdownText inline>{f.heading}</MarkdownText>
                </h4>
                <MarkdownText>{f.explanation}</MarkdownText>
                <References ids={f.source_ids} />
              </div>
            ))}
            <h4>Conclusion</h4>
            <MarkdownText>{data.conclusion}</MarkdownText>
            <Points title="Limitations" items={data.limitations} />
          </>
        )}
        {!!citations?.length && (
          <div className="references">
            <h4>Supporting citations</h4>
            {citations.map((c, i) => (
              <SourceRow index={i} key={i}>
                <span>[{c.source_id || i + 1}]</span>
                <div>
                  {c.title || c.citation}
                  <Metadata item={c} />
                </div>
                {!privatePDF && (
                  <div className="row">
                    <Source url={c.source_url} />
                    <Save id={c.document_id} />
                  </div>
                )}
              </SourceRow>
            ))}
          </div>
        )}
      </article>
    </CitationScope>
  );
}
