import React, { useMemo, useState } from "react";
import { Search, ReceiptText, ChevronRight } from "lucide-react";
import { QueryState, usePagedQuery, useBackFromEmpty } from "../components/Paging";
import { feedInterval, feedStaleTime } from "../core/network";
import { money } from "../api";
import { Pager } from "../components/Forms";
import { navigate } from "../core/router";

const state = (b) =>
  b.paid
    ? { label: "Paid", tone: "ok", key: "paid" }
    : b.paymentStatus === "PARTIALLY_PAID"
      ? { label: "Partially paid", tone: "warn", key: "due" }
      : { label: "Unpaid", tone: "bad", key: "due" };
const FILTERS = [["all", "All"], ["due", "Needs payment"], ["paid", "Paid"]];

export default function Bills({ call, page, setPage, feedKey, live }) {
  const q = usePagedQuery(["feed", feedKey, "bill-history"], call, "/staff/bills/page", page, {}, {
    staleTime: feedStaleTime(live),
    refetchOnReconnect: !live,
    refetchInterval: (q) => feedInterval(live, q.state.error?.status),
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: !live,
  });
  const all = q.data?.items || [];
  useBackFromEmpty(q, page, setPage, all);
  const [filter, setFilter] = useState("all");
  const [term, setTerm] = useState("");
  const bills = useMemo(() => {
    const t = term.trim().toLowerCase();
    return all.filter(
      (b) => (filter === "all" || state(b).key === filter) && (!t || `${b.tableName} ${b.billNumber}`.toLowerCase().includes(t)),
    );
  }, [all, filter, term]);
  const open = (b) => navigate("/bills/view/" + encodeURIComponent(b.sessionId));
  return (
    <section>
      <div className="section-heading">
        <div>
          <h2>Bill history</h2>
          <p>Open any bill to view or print it.</p>
        </div>
      </div>
      <div className="bills-toolbar">
        <div className="seg" role="group" aria-label="Filter bills">
          {FILTERS.map(([k, l]) => (
            <button key={k} className={filter === k ? "active" : "light"} aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}</button>
          ))}
        </div>
        <label className="bills-search">
          <Search size={18} />
          <input type="search" placeholder="Search table or bill no." value={term} onChange={(e) => setTerm(e.target.value)} />
        </label>
      </div>
      <p role="alert">{q.error?.message}</p>
      <QueryState query={q} label="Loading bill history…">
        {bills.length === 0 && (
          <article className="empty">
            <ReceiptText size={38} />
            <h3>{all.length ? "No bills match" : "No bills issued yet"}</h3>
            <p>{all.length ? "Try another filter or search." : "Bills appear here after you generate them from a table."}</p>
          </article>
        )}
        <div className="bill-list">
          {bills.map((b) => {
            const s = state(b);
            return (
              <button key={b.id} className="bill-row light" onClick={() => open(b)}>
                <span className="bill-main">
                  <b>{b.tableName} · {b.billNumber}</b>
                  <small>{new Date(b.issuedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</small>
                </span>
                <span className={"badge " + s.tone}>{s.label}</span>
                <span className="bill-amt">
                  <b>{money(b.total, b.currency)}</b>
                  {!b.paid && <small>Due {money(b.balanceDue, b.currency)}</small>}
                </span>
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            );
          })}
        </div>
        <Pager page={page} setPage={setPage} more={q.data?.hasNext} busy={q.isFetching} count={bills.length} />
      </QueryState>
    </section>
  );
}
