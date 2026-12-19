import Analysis from "./Analysis";
import { useState } from "react";
import { Search, BookOpen, Columns2, FileText } from "lucide-react";
import { routes, useAction, useList, useWorkspace } from "./data";
import {
  Feedback,
  ListState,
  PageTitle,
  Limit,
  Result,
  Save,
  Metadata,
  Source,
  DocumentsList,
} from "./Shared";

const searchModes = {
  search: [
    "Hybrid search",
    "Match meaning and keywords across judgments and legislation.",
  ],
  semantic: [
    "Semantic search",
    "Find passages with similar meaning, even when the wording differs.",
  ],
  judgments: [
    "Find judgments",
    "Describe a dispute or legal issue to find related judgments and supporting passages.",
  ],
  provisions: [
    "Analyze provisions",
    "Ask which statutory provisions apply to a legal issue.",
  ],
};

export function LegalSearch({ page }) {
  const { api } = useWorkspace();
  const action = useAction();
  const [mode, setMode] = useState(page);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [result, setResult] = useState(null);
  function search(e) {
    e.preventDefault();
    if (!query.trim()) return;
    const term = query.trim();
    action.run("Searching the legal collection…", async () => {
      setResult(null);
      let data;
      if (mode === "search")
        data = await api("search/hybrid", {
          body: {
            query: term,
            ...(type && { filters: { document_type: type } }),
          },
        });
      if (mode === "semantic")
        data = await api("search/semantic?query=" + encodeURIComponent(term));
      if (mode === "judgments" || mode === "provisions")
        data = await api(
          "legal/" + (mode === "judgments" ? "similar-cases" : "provisions"),
          { body: { question: term } },
        );
      setResult({ term, data });
    });
  }
  return (
    <>
      <PageTitle title="Legal Search">{searchModes[mode][1]}</PageTitle>
      <div className="tabs">
        {Object.entries(searchModes).map(([id, [title]]) => (
          <button
            key={id}
            aria-pressed={id === mode}
            disabled={!!action.pending}
            onClick={() => {
              if (id === mode) return;
              setMode(id);
              setResult(null);
              action.clear();
            }}
          >
            {title}
          </button>
        ))}
      </div>
      <form className="sheet search-form" onSubmit={search}>
        <input
          type="search"
          required
          maxLength={1000}
          placeholder={
            mode === "provisions"
              ? "Which provisions apply?"
              : "Enter a question, case or legal concept"
          }
          aria-label="Search terms"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {mode === "search" && (
          <select
            aria-label="Document type"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="">All documents</option>
            <option value="act">Acts</option>
            <option value="judgment">Judgments</option>
          </select>
        )}
        <button className="btn" disabled={!!action.pending || !query.trim()}>
          <Search />
          Search
        </button>
      </form>
      <Feedback action={action} />
      <Limit feature="searches" />
      {result && (
        <>
          <h3 className="section-heading">Results for “{result.term}”</h3>
          {mode === "provisions" ? (
            <Result data={result.data} />
          ) : (
            <DocumentsList items={result.data} />
          )}
        </>
      )}
    </>
  );
}

export function DocumentSelect({
  items,
  label,
  disabledId,
  value,
  onChange,
  name,
}) {
  return (
    <label>
      {label}
      <select
        name={name}
        required
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
      >
        <option value="">Select a document</option>
        {items?.map((d) => (
          <option
            disabled={disabledId === d.document_id}
            value={d.document_id}
            key={d.document_id}
          >
            {d.title}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Library({ page }) {
  const { api } = useWorkspace();
  const list = useList(api, "legal/documents");
  const [filter, setFilter] = useState("");
  const [type, setType] = useState("");
  const [result, setResult] = useState(null);
  const action = useAction();
  const compare = page === "compare";
  const all = page === "library";
  const items = list.data;
  const visible = items?.filter(
    (d) =>
      (!type || d.document_type === type) &&
      [d.title, d.year, d.category, d.court, d.case_number]
        .join(" ")
        .toLowerCase()
        .includes(filter.trim().toLowerCase()),
  );
  function analyze(id, second) {
    const path = compare ? "compare" : "summarize";
    const body = compare
      ? { case_one_id: id, case_two_id: second }
      : { document_id: id };
    action.run(
      compare ? "Comparing judgments…" : "Preparing summary…",
      async () => {
        setResult(null);
        setResult(await api("legal/" + path, { body }));
      },
    );
  }
  function clearAnalysis() {
    setResult(null);
    action.clear();
  }
  return (
    <>
      <PageTitle title={routes[page]}>
        {all
          ? "Browse acts and judgments, save sources, or request an AI summary."
          : compare
            ? "Select judgments from the Legal Library or upload private PDFs to compare their reasoning and outcomes."
            : "Select a library document or upload a private PDF for a summary with supporting citations."}
      </PageTitle>
      <div className="tabs library-tabs">
        <a aria-current={all ? "page" : undefined} href="#library">
          <BookOpen />
          Browse
        </a>
        <a
          aria-current={page === "summarize" ? "page" : undefined}
          href="#summarize"
        >
          <FileText />
          Summarize
        </a>
        <a aria-current={compare ? "page" : undefined} href="#compare">
          <Columns2 />
          Compare
        </a>
      </div>
      {all && (
        <ListState list={list} empty="The library has no documents yet." />
      )}
      {all && !!items?.length && (
        <>
          <div className="search-form">
            <input
              type="search"
              placeholder="Filter by title, court, topic or year"
              aria-label="Filter library"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
            <select
              value={type}
              aria-label="Type"
              onChange={(e) => setType(e.target.value)}
            >
              <option value="">All documents</option>
              <option value="judgment">Judgments</option>
              <option value="act">Acts</option>
            </select>
          </div>
          <div className="section-heading">
            {visible.length} {visible.length === 1 ? "document" : "documents"}
          </div>
        </>
      )}
      {!all && (
        <Analysis
          library={list}
          compare={compare}
          action={action}
          onAnalyze={analyze}
          onChange={clearAnalysis}
        />
      )}
      <Feedback action={action} />
      <Limit feature={compare ? "comparisons" : "research"} />
      {result && <Result data={result} />}
      {all &&
        visible?.map((d) => (
          <article className="sheet library-entry" key={d.document_id}>
            <div>
              <span className="eyebrow">{d.document_type}</span>
              <h3>{d.title}</h3>
              <Metadata item={d} />
            </div>
            <div className="row">
              <Source url={d.source_url} />
              <Save id={d.document_id} />
              <button
                className="sub-action"
                disabled={!!action.pending}
                onClick={() => {
                  analyze(d.document_id);
                  window.scrollTo({ top: 0, behavior: "instant" });
                }}
              >
                <FileText />
                Summarize
              </button>
            </div>
          </article>
        ))}
    </>
  );
}
