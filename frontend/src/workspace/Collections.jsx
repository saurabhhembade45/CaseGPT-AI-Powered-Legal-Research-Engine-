import PagedList from "./PagedList";
import { usePages } from "./usePages";
import { useState } from "react";
import {
  ArrowRight,
  Download,
  FileText,
  MessageSquare,
  Pencil,
  RefreshCw,
} from "lucide-react";
import { useWorkspace, useList, useAction, dateLabel } from "./data";
import {
  ListState,
  PageTitle,
  Feedback,
  Limit,
  Remove,
  Result,
  Upload,
  Source,
} from "./Shared";
import { MarkdownText } from "./MarkdownText";
import { DocumentSelect } from "./Research";

export function Documents() {
  const { api, usage, attach, detach } = useWorkspace();
  const docs = usePages(api, "documents");
  const action = useAction();
  return (
    <>
      <PageTitle title="My Documents">
        Upload a private PDF, then ask questions about its contents.{" "}
        {usage && "Maximum size: " + usage.pdfMaxMB + " MB per PDF."}
      </PageTitle>
      <div className="row">
        <Upload action={action} onUploaded={docs.first} />
        <button
          className="sub-action"
          onClick={docs.reload}
          disabled={docs.loading}
        >
          <RefreshCw />
          Refresh
        </button>
      </div>
      <Feedback action={action} />
      <Limit feature="uploads" />
      <Limit feature="documentQA" />
      <PagedList
        label="Documents"
        list={docs}
        empty="No documents yet. Upload a PDF to get started."
      >
        {docs.data?.map((d) => (
          <article key={d.id} className="sheet library-entry">
            <div>
              <span className="eyebrow">{d.status}</span>
              <h3>{d.originalName}</h3>
              <small>
                {dateLabel(d.createdAt)} · {Math.ceil(d.fileSize / 1024)} KB{" "}
                {d.totalPages && " · " + d.totalPages + " pages"}
              </small>
              {d.errorMessage && <p>{d.errorMessage}</p>}
            </div>
            <div className="row">
              {d.status === "READY" && (
                <button className="sub-action" onClick={() => attach(d)}>
                  <MessageSquare />
                  Ask about PDF
                </button>
              )}
              {d.status !== "PROCESSING" && (
                <Remove
                  name={d.originalName}
                  path={"documents/" + d.id}
                  onRemoved={() => {
                    detach(d);
                    docs.remove(d.id);
                  }}
                />
              )}
            </div>
          </article>
        ))}
      </PagedList>
    </>
  );
}

function ReportContext({ mode }) {
  const { api } = useWorkspace();
  const list = useList(api, "legal/documents");
  const [first, select] = useState("");
  const compare = mode === "pair";
  const items = list.data?.filter(
    (d) => !compare || d.document_type === "judgment",
  );
  return (
    <>
      <ListState list={list} />
      <DocumentSelect
        label={compare ? "First judgment" : "Document"}
        items={items}
        value={first}
        name={compare ? "case_one_id" : "document_id"}
        onChange={select}
      />
      {compare && (
        <>
          <DocumentSelect
            key={first}
            label="Second judgment"
            items={items}
            name="case_two_id"
            disabledId={first}
          />
          <small>A report comparing judgments also uses one comparison.</small>
        </>
      )}
    </>
  );
}

export function Reports() {
  const { api } = useWorkspace();
  const list = usePages(api, "reports");
  const [mode, setMode] = useState("question");
  const [report, select] = useState(null);
  const action = useAction();
  const disabled = !!action.pending;
  function generate(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    action.run("Researching and checking report sources…", async () => {
      select(null);
      const result = await api("reports/generate", { body });
      select(result);
      list.first();
      form.reset();
      setMode("question");
    });
  }
  return (
    <>
      <PageTitle title="Research Reports">
        Generate a cited research report or download a saved report as a PDF.
      </PageTitle>
      <form className="sheet stack" onSubmit={generate}>
        <fieldset className="stack" disabled={disabled}>
          <label>
            Research question
            <textarea
              name="question"
              required
              maxLength={1000}
              rows={3}
              placeholder="What should the report address?"
            />
          </label>
          <label>
            Research scope
            <select value={mode} onChange={(e) => setMode(e.target.value)}>
              <option value="question">General research</option>
              <option value="document">One library document</option>
              <option value="pair">Two judgments</option>
            </select>
          </label>
          {mode !== "question" && <ReportContext key={mode} mode={mode} />}
          <button className="btn">
            <FileText />
            Generate report
          </button>
        </fieldset>
      </form>
      <Feedback action={action} />
      <Limit feature="reports" />
      {mode === "pair" && <Limit feature="comparisons" />}
      {report && (
        <>
          <div className="row section-heading">
            <button
              className="sub-action"
              disabled={disabled}
              onClick={() =>
                action.run("Downloading…", () =>
                  api("reports/" + report.id + "/download", {
                    download: "CaseGPT-" + report.id + ".pdf",
                  }),
                )
              }
            >
              <Download />
              Download PDF
            </button>
            <button className="sub-action" onClick={() => select(null)}>
              Close report
            </button>
          </div>
          <Result data={report.content} citations={report.citations} />
        </>
      )}
      <h3 className="section-heading">Saved reports</h3>
      <PagedList
        label="Reports"
        list={list}
        empty="Your generated reports will appear here."
      >
        {list.data?.map((r) => (
          <div className="sheet library-entry" key={r.id}>
            <div>
              <h3>
                <MarkdownText inline>{r.title}</MarkdownText>
              </h3>
              <small>{dateLabel(r.createdAt)}</small>
            </div>
            <div className="row">
              <button
                className="sub-action"
                disabled={disabled}
                onClick={() =>
                  action.run("Opening report…", async () => {
                    select(null);
                    window.scrollTo({ top: 0, behavior: "instant" });
                    select(await api("reports/" + r.id));
                  })
                }
              >
                Open report
                <ArrowRight />
              </button>
              <Remove
                disabled={disabled}
                name={r.title}
                path={"reports/" + r.id}
                onRemoved={() => {
                  if (report?.id === r.id) select(null);
                  list.remove(r.id);
                }}
              />
            </div>
          </div>
        ))}
      </PagedList>
    </>
  );
}

function SavedItem({ item, history }) {
  const { api, bookmarks, threads, openThread, forget } = useWorkspace();
  const list = history ? threads : bookmarks;
  const path = (history ? "conversations/" : "bookmarks/") + item.id;
  const [editing, edit] = useState(false);
  const action = useAction();
  function save(e) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    action.run("Saving…", async () => {
      const saved = await api(path, { method: "PATCH", body });
      edit(false);
      list.update(saved);
    });
  }
  return (
    <article className="sheet">
      <h3>{item.title}</h3>
      <small>
        {dateLabel(item.updatedAt || item.createdAt)}{" "}
        {item.category && " · " + item.category}
      </small>
      {editing ? (
        <form className="stack" onSubmit={save}>
          {history ? (
            <label>
              Research title
              <input
                name="title"
                maxLength={100}
                defaultValue={item.title}
                required
              />
            </label>
          ) : (
            <label>
              Notes
              <textarea
                rows={3}
                maxLength={2000}
                name="notes"
                defaultValue={item.notes || ""}
              />
            </label>
          )}
          <div className="row">
            <button className="btn" disabled={!!action.pending}>
              Save
            </button>
            <button
              type="button"
              className="sub-action"
              onClick={() => {
                action.clear();
                edit(false);
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          {item.notes && <p>{item.notes}</p>}
          <div className="row">
            {history ? (
              <button
                className="sub-action"
                onClick={() => openThread(item.id)}
              >
                Continue research <ArrowRight />
              </button>
            ) : (
              <Source url={item.sourceUrl} />
            )}
            <button className="sub-action" onClick={() => edit(true)}>
              <Pencil />
              {history ? "Rename" : item.notes ? "Edit notes" : "Add notes"}
            </button>
            <Remove
              path={path}
              name={item.title}
              onRemoved={() => {
                if (history) forget(item.id);
                list.remove(item.id);
              }}
            />
          </div>
        </>
      )}
      <Feedback action={action} />
    </article>
  );
}

export function Saved({ history = false }) {
  const { threads, bookmarks } = useWorkspace();
  const list = history ? threads : bookmarks;
  return (
    <>
      <PageTitle title={history ? "Research history" : "Bookmarks"}>
        {history
          ? "Return to a conversation or organize your previous research."
          : "Keep important sources and your notes together."}
      </PageTitle>
      <PagedList
        label={history ? "Conversations" : "Bookmarks"}
        append={history}
        list={list}
        empty={
          history ? (
            <a href="#workspace">Start your first research conversation →</a>
          ) : (
            <a href="#library">
              Browse the Legal Library to save your first source →
            </a>
          )
        }
      >
        {list.data?.map((item) => (
          <SavedItem key={item.id} history={history} item={item} />
        ))}
      </PagedList>
    </>
  );
}
