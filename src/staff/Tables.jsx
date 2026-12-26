import TableSearch from "./TableSearch";
import ManualOrder from "./ManualOrder";
import BillDialog from "./BillDialog";
import { nextOrderAction, statusText } from "./orderActions";
import React, { useState } from "react";
import { Bell, GlassWater, ReceiptText, Users, KeyRound } from "lucide-react";
import { feedInterval, feedStaleTime } from "../core/network";
import { useAction, human, money } from "../api";
import { paymentForTable } from "./billingModel.js";
import { Ticket } from "./Ticket";
import {
  Pager,
  QueryState,
  usePagedQuery,
  useBackFromEmpty,
} from "../components/Paging";
export const requestLabel = {
  CALL_WAITER: "Call waiter",
  WATER_BOTTLE: "Water",
  REQUEST_BILL: "Payment requested",
};
export const tableStatus = (t) =>
  !t.enabled
    ? "Disabled"
    : t.occupied
      ? "Occupied"
      : t.reserved
        ? "Reserved"
        : "Available";
export function RequestChip({ type }) {
  const Icon =
    type === "REQUEST_BILL"
      ? ReceiptText
      : type === "WATER_BOTTLE"
        ? GlassWater
        : Bell;
  return (
    <span
      className={
        "request-chip " + (type === "REQUEST_BILL" ? "payment-chip" : "")
      }
    >
      <Icon size={15} />
      {requestLabel[type] || human(type)}
    </span>
  );
}
function TableForm({ table, call, refresh }) {
  const { run, busy, error } = useAction();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const d = Object.fromEntries(new FormData(e.currentTarget));
        run(async () => {
          await call(
            "/staff/tables" + (table ? "/" + table.id : ""),
            table ? "PUT" : "POST",
            { name: d.name, capacity: Number(d.capacity) },
          );
          await refresh();
        });
      }}
    >
      <label>
        Table name
        <input name="name" maxLength={40} required defaultValue={table?.name} />
      </label>
      <label>
        Seats
        <input
          name="capacity"
          type="number"
          min="1"
          max="100"
          required
          defaultValue={table?.capacity || 2}
        />
      </label>
      <button disabled={busy}>{table ? "Save changes" : "Add table"}</button>
      <p role="alert">{error}</p>
    </form>
  );
}
function DeleteTable({ table, call, refresh }) {
  const [confirming, setConfirming] = useState(false);
  const { run, busy, error } = useAction();
  if (table.occupied || table.reserved) {
    return <small>{table.occupied ? "Close the session" : "Release the reservation"} before deleting.</small>;
  }
  if (!confirming) {
    return (
      <button type="button" className="light" style={{ color: "#b42318" }}
        onClick={() => setConfirming(true)}>
        Delete table
      </button>
    );
  }
  return (
    <div role="group" aria-label="Confirm table deletion"
      style={{ padding: 14, background: "#fff5f4", color: "#77231d", borderRadius: 12 }}>
      <strong>Delete {table.name}?</strong>
      <p>Its QR code will stop working. Past orders and bills will stay in your records.</p>
      {error && <p role="alert">{error}</p>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button type="button" className="light" disabled={busy}
          onClick={() => setConfirming(false)}>Cancel</button>
        <button type="button" disabled={busy} style={{ background: "#b42318", color: "white" }}
          onClick={() => run(async () => {
            await call("/staff/tables/" + table.id, "DELETE");
            await refresh();
          })}>
          {busy ? "Deleting…" : "Confirm delete"}
        </button>
      </div>
    </div>
  );
}

export function TableEditor({ tenant, call, refresh: refreshActivity, live }) {
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const searchTables = React.useCallback((value) => {
    setSearch(value);
    setPage(0);
  }, []);
  const q = usePagedQuery(
    ["feed", "staff:" + tenant + ":RESTAURANT_ADMIN", "table-editor"],
    call,
    "/staff/tables/page",
    page,
    { search },
    {
      staleTime: feedStaleTime(live),
      refetchInterval: (q) => feedInterval(live, q.state.error?.status),
      refetchIntervalInBackground: false,
      refetchOnWindowFocus: !live,
      refetchOnReconnect: !live,
    },
  );
  const tables = q.data?.items || [];
  useBackFromEmpty(q, page, setPage, tables);
  const refresh = refreshActivity;
  const { run, busy, error } = useAction();
  return (
    <section>
      <article>
        <h3>Add a table</h3>
        <TableForm call={call} refresh={refresh} />
      </article>
      <p role="alert">{error}</p>
      <TableSearch value={search} onChange={searchTables} busy={q.isFetching} />
      <QueryState query={q} label="Loading tables…">
        {search && !tables.length && <p>No tables match your search.</p>}
        <div className="cards">
          {tables.map((t) => (
            <article key={t.id}>
              <h3>{t.name}</h3>
              <p>
                {t.capacity} seats · {tableStatus(t)}
              </p>
              {!t.occupied && (
                <details>
                  <summary>Edit table</summary>
                  <TableForm table={t} call={call} refresh={refresh} />
                </details>
              )}
              {!t.occupied && (
                <button
                  className="light"
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      await call(
                        "/staff/tables/" + t.id + "/enabled",
                        "PATCH",
                        {
                          enabled: !t.enabled,
                        },
                      );
                      await refresh();
                    })
                  }
                >
                  {t.enabled ? "Disable table" : "Enable table"}
                </button>
              )}
              <button
                className="light"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    const blob = await call(
                      "/staff/tables/" + t.id + "/qr.png",
                    );
                    const link = document.createElement("a");
                    link.href = URL.createObjectURL(blob);
                    link.download =
                      t.name.replace(/[^a-zA-Z0-9 _-]/g, "_") + ".png";
                    document.body.append(link);
                    link.click();
                    link.remove();
                    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
                  })
                }
              >
                Download QR
              </button>
              {/^https?:\/\//i.test(t.customerUrl || "") && (
                <a
                  className="customer-link"
                  href={t.customerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open customer menu ↗
                </a>
              )}
              <DeleteTable table={t} call={call} refresh={refresh} />
            </article>
          ))}
        </div>
        <Pager
          page={page}
          setPage={setPage}
          more={q.data?.hasNext}
          busy={q.isFetching}
          count={tables.length}
        />
      </QueryState>
    </section>
  );
}
function SessionRounds({
  table,
  call,
  feedKey,
  live,
  showFoodStatus,
  role,
  busy,
  update,
}) {
  const [page, setPage] = useState(0);
  const q = usePagedQuery(
    ["feed", feedKey, "table-orders", table.sessionId],
    call,
    "/staff/sessions/" + table.sessionId + "/orders/page",
    page,
    {},
    {
      staleTime: feedStaleTime(live),
      refetchOnReconnect: !live,
      refetchInterval: (q) => feedInterval(live, q.state.error?.status),
      refetchIntervalInBackground: false,
      refetchOnWindowFocus: !live,
    },
  );
  const rows = q.data?.items || [];
  useBackFromEmpty(q, page, setPage, rows);
  return (
    <QueryState query={q} label="Loading table orders…" rows={1}>
      {rows.length === 0 && <p>No orders.</p>}
      {rows.map((o) => {
        const next = nextOrderAction(o.status, role, showFoodStatus);
        return (
          <div className="line" key={o.id}>
            <p>
              {o.items.map((i) => i.quantity + " × " + i.name).join(", ")} ·{" "}
              {statusText(o.status, showFoodStatus)}
            </p>
            {role === "RESTAURANT_ADMIN" && o.status !== "CANCELLED" && (
              <button
                type="button"
                className="light"
                disabled={busy}
                onClick={() => {
                  const dishes = o.items
                    .map((i) => i.quantity + " × " + i.name)
                    .join(", ");
                  if (
                    confirm(
                      "Remove this entire order from " +
                        table.name +
                        "? " +
                        dishes +
                        ". It will be excluded from the bill.",
                    )
                  )
                    update(
                      "/staff/sessions/" +
                        table.sessionId +
                        "/orders/" +
                        o.id +
                        "/void",
                    );
                }}
              >
                Remove order
              </button>
            )}
            {next && (
              <button
                className="light"
                disabled={busy}
                onClick={() =>
                  update(
                    "/staff/sessions/" +
                      o.sessionId +
                      "/orders/" +
                      o.id +
                      "/status",
                    "PATCH",
                    { status: next.target },
                  )
                }
              >
                {next.label}
              </button>
            )}
          </div>
        );
      })}
      <Pager
        page={page}
        setPage={setPage}
        more={q.data?.hasNext}
        busy={q.isFetching}
      />
    </QueryState>
  );
}
function FloorCard({
  table: t,
  requests,
  publicCalls,
  orders,
  pending,
  call,
  refresh,
  admin,
  onBill,
  showFoodStatus = true,
  billingOnly = false,
  activitySummary,
  feedKey,
  live,
}) {
  const { run, busy, error } = useAction();
  const [code, setCode] = useState(null);
  const [billing, setBilling] = useState(false);
  const [orderOpen, setOrderOpen] = useState(false);
  const base = "/staff/tables/" + t.id;
  const activity = requests.filter((r) => r.sessionId === t.sessionId);
  const pay = activity.some((r) => r.type === "REQUEST_BILL");
  const calls = publicCalls.filter((c) => c.tableId === t.id);
  const rounds = orders.filter(
    (o) => o.sessionId === t.sessionId && o.status !== "CANCELLED",
  );
  const update = (path, method = "POST", body) =>
    run(async () => {
      setBilling(false);
      await call(path, method, body);
      await refresh();
    });
  const [adding, setAdding] = useState(false);
  const roundCount = activitySummary?.rounds ?? rounds.length;
  const unfinished =
    activitySummary?.unfinished ??
    rounds.filter((o) => o.status !== "SERVED").length;
  const canBill = t.occupied && roundCount > 0 && (!billingOnly || pay);
  const activeRounds = rounds.filter(
    (o) => !["SERVED", "CANCELLED"].includes(o.status),
  );
  const staffRole = admin ? "RESTAURANT_ADMIN" : "WAITER";
  const canIssue = canBill && unfinished === 0 && !adding;
  return (
    <article className={"table-card " + (pay ? "payment-priority" : "")}>
      <div className="row table-head">
        <div className="table-icon">
          <Users size={23} />
        </div>
        <div className="grow">
          <h3>{t.name}</h3>
          <p>{t.capacity} seats</p>
        </div>
        <span className={"status-pill " + tableStatus(t).toLowerCase()}>
          {tableStatus(t)}
        </span>
      </div>
      {pending.length > 0 && (
        <section aria-label={"Pending orders for " + t.name}>
          <span className="request-chip">
            {pending.length} {pending.length === 1 ? "order" : "orders"}{" "}
            awaiting approval
          </span>
          <fieldset disabled={busy}>
            {pending.map((order) => (
              <Ticket
                key={order.id}
                order={order}
                role={admin ? "RESTAURANT_ADMIN" : "WAITER"}
                act={update}
              />
            ))}
          </fieldset>
        </section>
      )}
      {calls.map((c) => (
        <div className="row activity" key={c.id}>
          <RequestChip type="CALL_WAITER" />
          <span className="grow" />
          <button
            className="light"
            disabled={busy}
            onClick={() =>
              update("/staff/table-calls/" + c.id + "/resolve", "PATCH")
            }
          >
            Resolve
          </button>
        </div>
      ))}
      {activity.map((r) => (
        <div className="row activity" key={r.id}>
          <RequestChip type={r.type} />
          <span className="grow" />
          {r.type === "REQUEST_BILL" ? (
            <small>Awaiting bill</small>
          ) : (
            <button
              className="light"
              disabled={busy}
              onClick={() =>
                update(
                  "/staff/sessions/" +
                    r.sessionId +
                    "/requests/" +
                    r.id +
                    "/resolve",
                  "PATCH",
                )
              }
            >
              Done
            </button>
          )}
        </div>
      ))}
      {admin && !billingOnly && t.occupied && t.enabled && (
        <div>
          {!adding ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setBilling(false);
                setAdding(true);
              }}
            >
              + Add order
            </button>
          ) : (
            <ManualOrder
              table={t}
              feedKey={feedKey}
              call={call}
              refresh={refresh}
              busy={busy}
              run={run}
              close={() => setAdding(false)}
            />
          )}
        </div>
      )}
      {!billingOnly && !orderOpen && unfinished > 0 && (
        <section aria-label={"Active orders for " + t.name}>
          {activeRounds.map((o) => {
            const next = nextOrderAction(o.status, staffRole, showFoodStatus);
            return (
              <div className="row activity" key={o.id}>
                <div
                  className="grow"
                  style={{ minWidth: 0, overflowWrap: "anywhere" }}
                >
                  <small>{statusText(o.status, showFoodStatus)}</small>
                  {o.items.map((item, index) => (
                    <div key={index}>
                      {item.quantity} × {item.name}
                      {item.note && " · " + item.note}
                    </div>
                  ))}
                  {o.note && <small>{o.note}</small>}
                </div>
                {next && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      update(
                        "/staff/sessions/" +
                          t.sessionId +
                          "/orders/" +
                          o.id +
                          "/status",
                        "PATCH",
                        { status: next.target },
                      )
                    }
                  >
                    {next.label}
                  </button>
                )}
              </div>
            );
          })}
          {unfinished > activeRounds.length && (
            <p>Open table activity to manage all {unfinished} active orders.</p>
          )}
        </section>
      )}
      {roundCount > 0 && (
        <details onToggle={(e) => setOrderOpen(e.currentTarget.open)}>
          <summary>
            {roundCount} {roundCount === 1 ? "order" : "orders"} · View activity
          </summary>
          {orderOpen && (
            <SessionRounds
              table={t}
              call={call}
              feedKey={feedKey}
              live={live}
              showFoodStatus={showFoodStatus}
              role={admin ? "RESTAURANT_ADMIN" : "WAITER"}
              busy={busy}
              update={update}
            />
          )}
        </details>
      )}
      {t.enabled && (
        <div className="table-actions">
          {!billingOnly && admin && !t.occupied && pending.length === 0 && (
            <button
              className="light"
              disabled={busy}
              onClick={() =>
                update(base + "/reserved", "PATCH", { enabled: !t.reserved })
              }
            >
              {t.reserved ? "Release reservation" : "Reserve"}
            </button>
          )}
          {!billingOnly && !t.occupied && pending.length === 0 && (
            <button
              className="light"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  setCode(await call(base + "/open", "POST"));
                  await refresh();
                })
              }
            >
              Open table
            </button>
          )}
          {t.occupied && (
            <>
              {!billingOnly && (
                <button
                  className="light"
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      if (
                        !confirm(
                          "Reissue access? This revokes the previous guest device.",
                        )
                      )
                        return;
                      setCode(await call(base + "/reissue", "POST"));
                      await refresh();
                    })
                  }
                >
                  <KeyRound size={16} /> Reissue code
                </button>
              )}
              {admin && canBill && (
                <button
                  className={pay ? "" : "light"}
                  disabled={busy || !canIssue}
                  onClick={() => setBilling(true)}
                >
                  <ReceiptText size={16} /> Generate bill
                </button>
              )}
              {!billingOnly && (
                <button
                  className="light"
                  disabled={busy}
                  onClick={() =>
                    confirm("Close the empty or settled table?") &&
                    update(base + "/close")
                  }
                >
                  Close table
                </button>
              )}
              {!billingOnly && admin && t.sessionId && (
                <button
                  type="button"
                  className="light"
                  style={{ color: "#b42318" }}
                  disabled={busy}
                  onClick={() => {
                    if (
                      confirm(
                        "Cancel the current visit at " +
                          t.name +
                          "? All unbilled orders, including served food, will be cancelled. Guest access will end and the table will be free. This cannot be undone.",
                      )
                    )
                      update(
                        base +
                          "/sessions/" +
                          encodeURIComponent(t.sessionId) +
                          "/cancel",
                      );
                  }}
                >
                  Cancel visit & free table
                </button>
              )}
            </>
          )}
        </div>
      )}
      {code && t.occupied && (
        <div className="code-box">
          <b>Activation code (5 minutes)</b>
          <code>{code.activationCode}</code>
          <button className="light" onClick={() => setCode(null)}>
            Hide
          </button>
        </div>
      )}
      {admin && canBill && !adding && !canIssue && (
        <p role="status">Complete food orders before issuing a payment slip.</p>
      )}
      {admin && billing && canIssue && (
        <BillDialog
          t={t}
          call={call}
          refresh={refresh}
          onBill={onBill}
          close={() => setBilling(false)}
        />
      )}
      <p role="alert">{error}</p>
    </article>
  );
}
export default function Tables({
  tables,
  requests,
  tableCalls,
  orders,
  firstOrders,
  call,
  refresh,
  admin,
  onBill,
  showFoodStatus = true,
  filter = "All",
  setFilter,
  billingOnly = false,
  sessionActivity,
  feedKey,
  live,
}) {
  const summary = (t) =>
    sessionActivity
      ? sessionActivity[t.sessionId] || { rounds: 0, unfinished: 0 }
      : undefined;
  const payment = (t) =>
    paymentForTable(t, requests, orders, summary(t)).requested;
  const pendingByTable = new Map();
  for (const order of firstOrders) {
    const entries = pendingByTable.get(order.tableId) || [];
    entries.push(order);
    pendingByTable.set(order.tableId, entries);
  }
  const pendingCount = (table) => pendingByTable.get(table.id)?.length || 0;
  const list = [...tables].sort(
    (a, b) =>
      Number(payment(b)) - Number(payment(a)) ||
      Number(pendingCount(b) > 0) - Number(pendingCount(a) > 0) ||
      Number(b.occupied) - Number(a.occupied) ||
      a.name.localeCompare(b.name),
  );
  const selected = list.filter(
    (t) =>
      filter === "All" ||
      (filter === "Payment" && payment(t)) ||
      (filter === "Awaiting approval" && pendingCount(t) > 0) ||
      tableStatus(t) === filter,
  );
  return (
    <section>
      <div className="section-heading">
        <div>
          <h2>{billingOnly ? "Payment requests" : "Table activity"}</h2>
          <p>
            {billingOnly
              ? "Tables with a bill request and actual orders."
              : "Payment requests first, then tables awaiting order approval."}
          </p>
        </div>
        <span className="pill">{tables.length} tables</span>
      </div>
      {!billingOnly && (
        <nav>
          {[
            "All",
            "Payment",
            "Awaiting approval",
            "Occupied",
            "Reserved",
            "Available",
            "Disabled",
          ].map((f) => (
            <button
              key={f}
              className={f === filter ? "active" : "light"}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </nav>
      )}
      <div className="cards">
        {selected.map((t) => (
          <FloorCard
            key={t.id + ":" + t.sessionId}
            table={t}
            requests={requests}
            publicCalls={tableCalls}
            orders={orders}
            pending={pendingByTable.get(t.id) || []}
            call={call}
            refresh={refresh}
            admin={admin}
            onBill={onBill}
            showFoodStatus={showFoodStatus}
            billingOnly={billingOnly}
            activitySummary={summary(t)}
            feedKey={feedKey}
            live={live}
          />
        ))}
      </div>
      {!selected.length && (
        <article className="empty">
          {billingOnly
            ? "No payment requests."
            : "No tables match this filter."}
        </article>
      )}
    </section>
  );
}
