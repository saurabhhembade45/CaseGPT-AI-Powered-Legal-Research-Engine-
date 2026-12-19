import { useLayoutEffect, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ListState } from "./Shared";
import "./Pagination.css";

function Pager({ list, label }) {
  const { pagination, go, loading } = list;
  if (!pagination || pagination.totalPages < 2) return null;
  const { page, totalPages, hasNextPage, hasPreviousPage } = pagination;
  const count = Math.min(5, totalPages);
  const first = Math.max(1, Math.min(page - 2, totalPages - count + 1));
  const numbers = Array.from({ length: count }, (_, i) => first + i);
  return (
    <div
      className="page-controls"
      role="navigation"
      aria-label={label + " pages"}
    >
      <button
        disabled={loading || !hasPreviousPage}
        onClick={() => go(page - 1)}
      >
        <ChevronLeft /> Previous
      </button>
      <div className="page-numbers">
        {numbers.map((n) => (
          <button
            key={n}
            aria-label={"Page " + n}
            aria-current={n === page ? "page" : undefined}
            disabled={loading}
            onClick={() => go(n)}
          >
            {n}
          </button>
        ))}
      </div>
      <button disabled={loading || !hasNextPage} onClick={() => go(page + 1)}>
        Next <ChevronRight />
      </button>
    </div>
  );
}

export default function PagedList({
  list,
  label,
  empty,
  children,
  append = false,
}) {
  const top = useRef(null);
  const { pagination, scroll, loading, error, data } = list;
  useLayoutEffect(() => {
    if (scroll)
      top.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [pagination, scroll]);
  if (!data?.length)
    return <ListState list={loading ? { data: null } : list} empty={empty} />;
  const { page, total, totalPages, hasNextPage } = pagination;
  const noun = total === 1 ? label.slice(0, -1) : label;
  const summary = append
    ? data.length + " of " + total
    : "Page " + page + " of " + totalPages + " \u00b7 " + total;
  return (
    <div className="paged-list" ref={top}>
      <div aria-busy={loading}>{children}</div>
      <div className="page-footer">
        <span role="status">
          {loading ? "Loading…" : summary + " " + noun.toLowerCase()}
        </span>
        {error ? (
          <ListState list={list} />
        ) : append ? (
          hasNextPage && (
            <button
              className="sub-action"
              disabled={loading}
              onClick={() => list.go(page + 1)}
            >
              Load More
            </button>
          )
        ) : (
          <Pager list={list} label={label} />
        )}
      </div>
    </div>
  );
}
