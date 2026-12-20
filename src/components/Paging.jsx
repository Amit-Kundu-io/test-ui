import React, { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
export const PAGE_SIZE = 25;
export function pagePath(path, page = 0, extra = {}) {
  return (
    path +
    "?" +
    new URLSearchParams({
      page: String(page),
      size: String(PAGE_SIZE),
      ...extra,
    })
  );
}
export function usePagedQuery(
  key,
  call,
  path,
  page,
  params = {},
  options = {},
) {
  return useQuery({
    queryKey: [...key, page, params],
    queryFn: () => call(pagePath(path, page, params)),
    ...options,
  });
}
export function Loading({ label = "Loading…", rows = 3 }) {
  return (
    <div className="restova-loading" role="status" aria-live="polite">
      <span>
        <RefreshCw className="restova-spin" size={17} /> {label}
      </span>
      <div className="restova-skeletons" aria-hidden="true">
        {Array.from({ length: rows }, (_, i) => (
          <div className="restova-skeleton" key={i}>
            <i />
            <i />
            <i />
          </div>
        ))}
      </div>
    </div>
  );
}
export function QueryState({ query, label = "Loading…", children, rows = 3 }) {
  if (query.isPending) return <Loading label={label} rows={rows} />;
  if (query.error && !query.data)
    return (
      <div className="restova-query-error">
        <p role="alert">{query.error.message}</p>
        <button className="light" onClick={() => query.refetch()}>
          Retry
        </button>
      </div>
    );
  return (
    <div aria-busy={query.isFetching}>
      {query.error && <p role="alert">{query.error.message}</p>}
      {query.isFetching && (
        <p className="restova-sync" role="status">
          <RefreshCw size={14} className="restova-spin" /> Updating…
        </p>
      )}
      {children}
    </div>
  );
}
export function Pager({
  page,
  setPage,
  more,
  busy = false,
  count,
  always = false,
}) {
  if (!always && !more && !page) return null;
  return (
    <div className="restova-pager" role="navigation" aria-label="Pagination">
      <button
        type="button"
        className="light"
        disabled={!page || busy}
        onClick={() => setPage(page - 1)}
      >
        <ChevronLeft size={16} /> Previous
      </button>
      <span>
        Page {page + 1}
        {count != null && <small>{count} records</small>}
      </span>
      <button
        type="button"
        className="light"
        disabled={!more || busy}
        onClick={() => setPage(page + 1)}
      >
        Next <ChevronRight size={16} />
      </button>
    </div>
  );
}
// Mutations / realtime may remove the final row from the current page.
export function useBackFromEmpty(query, page, setPage, items) {
  useEffect(() => {
    if (page > 0 && query.isSuccess && !query.isFetching && !items.length)
      setPage(page - 1);
  }, [query.isSuccess, query.isFetching, page, items.length, setPage]);
}
