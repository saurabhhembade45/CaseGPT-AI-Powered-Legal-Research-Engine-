import { ArrowLeft, ArrowRight, Clock3 } from "lucide-react";
import "./Usage.css";

function resetLabel(usage) {
  return (
    new Intl.DateTimeFormat("en-IN", {
      timeZone: usage.timeZone,
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(usage.resetAt)) + " IST"
  );
}

function progress(meter) {
  if (meter.limit === null) return null;
  return (
    <progress
      aria-label={meter.label}
      max={meter.limit || 1}
      value={meter.limit ? meter.consumed : 1}
    />
  );
}

export function Notice({ usage, meter }) {
  if (!meter.warning && meter.remaining !== 0) return null;
  const exhausted = meter.consumed >= meter.limit;
  return (
    <div className="usage-notice" role="status">
      {exhausted
        ? "Daily limit reached. Resets " + resetLabel(usage) + "."
        : meter.remaining === 0
          ? "Remaining requests are in progress."
          : Math.floor((meter.consumed * 100) / meter.limit) +
            "% of daily limit used."}
    </div>
  );
}

function Loading({ error, retry }) {
  return error ? (
    <div role="alert">
      {error} <button onClick={retry}>Retry</button>
    </div>
  ) : (
    <span role="status">Loading usage...</span>
  );
}

export function PlanSummary({ state, onView }) {
  const { usage } = state;
  const meter = usage?.features.research;
  return (
    <section className="plan-summary" aria-label="Current plan">
      {usage ? (
        <>
          <b>{usage.name}</b>
          <div className="plan-count">
            Research{" "}
            <span>
              {meter.consumed} / {meter.limit ?? "Unlimited"}
            </span>
          </div>
          {progress(meter)}
          <div>
            {meter.remaining === null
              ? "Unlimited requests"
              : meter.remaining + " remaining"}
          </div>
          <Notice usage={usage} meter={meter} />
          <div className="plan-reset">Resets at midnight IST</div>
          {Object.entries(usage.features)
            .filter(([id, item]) => id !== "research" && item.warning)
            .map(([id, item]) => (
              <div className="usage-notice" key={id}>
                {item.label} &middot; {item.remaining} left
              </div>
            ))}
        </>
      ) : (
        <Loading {...state} />
      )}
      <a href="#usage" onClick={onView}>
        View Usage <ArrowRight />
      </a>
    </section>
  );
}

export function UsagePage({ state }) {
  const { usage } = state;
  return (
    <main className="usage-page">
      <a href="#workspace">
        <ArrowLeft /> Back to research
      </a>
      <h2>Plan and usage</h2>
      {!usage ? (
        <Loading {...state} />
      ) : (
        <>
          <div className="usage-meta">
            <b>{usage.name}</b>
            <span>
              <Clock3 /> Next daily reset &middot; {resetLabel(usage)}
            </span>
          </div>
          <div className="usage-table">
            <div className="usage-row usage-head" aria-hidden="true">
              <span>Feature</span>
              <span>Daily limit</span>
              <span>Used</span>
              <span>Remaining</span>
            </div>
            {Object.entries(usage.features).map(([id, item]) => (
              <section className="usage-row" key={id} aria-label={item.label}>
                <div>
                  <b>{item.label}</b>
                  {id === "uploads" && (
                    <small>Up to {usage.pdfMaxMB} MB per PDF</small>
                  )}
                  {progress(item)}
                  {item.reserved > 0 && (
                    <small>{item.reserved} in progress</small>
                  )}
                  <Notice usage={usage} meter={item} />
                </div>
                <span>
                  <small>Daily limit</small>
                  {item.limit ?? "Unlimited"}
                </span>
                <span>
                  <small>Used</small>
                  {item.consumed}
                </span>
                <span>
                  <small>Remaining</small>
                  {item.remaining ?? "Unlimited"}
                </span>
              </section>
            ))}
          </div>
          <p>
            Remaining requests exclude work in progress. Failed requests return
            to your allowance.
          </p>
        </>
      )}
    </main>
  );
}
