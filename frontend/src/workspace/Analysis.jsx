import { useState } from "react";
import { Columns2, FileText, X } from "lucide-react";
import { useWorkspace } from "./data";
import { Limit, ListState, Metadata, Upload } from "./Shared";
import "./Analysis.css";

function DocumentPicker({ label, choice, otherId, library, action, onChange }) {
  const { usage } = useWorkspace();
  const pdf = choice?.pdf;
  const options = library.data ?? [];
  const selected = options.find((doc) => doc.document_id === choice?.id);
  return (
    <section className="sheet picker" role="group" aria-label={label}>
      <h3>{label}</h3>
      {pdf ? (
        <div className="picker-file">
          <FileText />
          <div className="picker-details">
            <strong>{pdf.originalName}</strong>
            <small>
              Private PDF
              {pdf.totalPages
                ? " · " +
                  pdf.totalPages +
                  (pdf.totalPages === 1 ? " page" : " pages")
                : ""}
            </small>
          </div>
          <button
            type="button"
            className="sub-action"
            title="Clear selection"
            aria-label={"Clear " + label.toLowerCase()}
            onClick={() => onChange(null)}
          >
            <X />
          </button>
        </div>
      ) : (
        <>
          <div className="picker-field">
            <select
              aria-label={label}
              required
              value={choice?.id ?? ""}
              disabled={!options.length}
              onChange={(e) =>
                onChange(e.target.value ? { id: e.target.value } : null)
              }
            >
              <option value="">Select from Legal Library</option>
              {options.map((doc) => (
                <option
                  key={doc.document_id}
                  value={doc.document_id}
                  disabled={doc.document_id === otherId}
                >
                  {doc.title}
                  {doc.document_id === otherId ? " · already selected" : ""}
                </option>
              ))}
            </select>
            <span>or</span>
            <Upload
              label="Upload private PDF"
              action={action}
              onUploaded={(doc) => {
                if (doc.status === "READY") onChange({ id: doc.id, pdf: doc });
              }}
            />
          </div>
          <ListState list={library} />
          {library.data && !options.length && (
            <small>No matching library documents.</small>
          )}
          {selected && (
            <div className="picker-details">
              <strong>{selected.title}</strong>
              <Metadata item={selected} />
            </div>
          )}
          {usage && <small>Private PDFs up to {usage.pdfMaxMB} MB</small>}
        </>
      )}
    </section>
  );
}

export default function Analysis({
  library,
  compare,
  action,
  onAnalyze,
  onChange,
}) {
  const labels = compare ? ["First judgment", "Second judgment"] : ["Document"];
  const [choices, setChoices] = useState(() => labels.map(() => null));
  const catalog = compare
    ? {
        ...library,
        data: library.data?.filter((doc) => doc.document_type === "judgment"),
      }
    : library;
  const valid =
    choices.every(Boolean) && (!compare || choices[0].id !== choices[1].id);

  return (
    <form
      className="analysis"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) onAnalyze(choices[0].id, choices[1]?.id);
      }}
    >
      <fieldset className="stack" disabled={!!action.pending}>
        <div className="analysis-pickers">
          {labels.map((label, index) => (
            <DocumentPicker
              key={label}
              label={label}
              choice={choices[index]}
              otherId={choices[1 - index]?.id}
              library={catalog}
              action={action}
              onChange={(choice) => {
                onChange();
                setChoices((prev) =>
                  prev.map((item, i) => (i === index ? choice : item)),
                );
              }}
            />
          ))}
        </div>
        <button className="btn" disabled={!valid}>
          {compare ? (
            <>
              <Columns2 />
              Compare judgments
            </>
          ) : (
            <>
              <FileText />
              Generate summary
            </>
          )}
        </button>
      </fieldset>
      <Limit feature="uploads" />
    </form>
  );
}
