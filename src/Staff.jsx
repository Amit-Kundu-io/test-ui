import { Subscription } from "./staff/Subscription";
import TableSearch from "./staff/TableSearch";
import { statusText } from "./staff/orderActions";
import React, {
  useState,
  useCallback,
  useMemo,
  useEffect,
  lazy,
  Suspense,
} from "react";

import { useNotificationSound } from "./staff/notifications/sound";
import Notifications from "./staff/notifications/Notifications";
import {
  ChefHat,
  Home,
  LayoutGrid,
  Bell,
  Settings as SettingsIcon,
  ReceiptText,
  RefreshCw,
} from "lucide-react";
import { cache, human, useAction, useFeed } from "./api";
import { navigate, usePath, parseStaffRoute, TAB_PATHS } from "./core/router";
import { ReceiptPopup } from "./staff/Receipt";

import { feedInterval, feedStaleTime } from "./core/network";
import {
  Loading,
  Pager,
  QueryState,
  pagePath,
  usePagedQuery,
  useBackFromEmpty,
} from "./components/Paging";
import { Ticket } from "./staff/Ticket";
import Tables from "./staff/Tables";
import Requests from "./staff/Requests";
// Heavy admin-only screens load on demand, keeping the first staff page small.
const Settings = lazy(() => import("./staff/Settings"));
const Bills = lazy(() => import("./staff/Bills"));
const BillPage = lazy(() => import("./staff/BillPage"));

export default function Staff({ user, call, onSignout }) {
  const role = user.role,
    tenant = user.restaurantId,
    kitchen = role === "KITCHEN",
    admin = role === "RESTAURANT_ADMIN";
  const sound = useNotificationSound([tenant, role, user.userId].join(":"));
  const path = usePath();
  const { tab, billTab, viewId } = parseStaffRoute(path, {
    admin,
    kitchen,
    role,
  });
  const [page, setPage] = useState(0),
    [filter, setFilter] = useState(""),
    [tableFilter, setTableFilter] = useState("All");
  const [tableTerm, setTableTerm] = useState("");
  const searchTables = useCallback((value) => {
    setTableTerm(value);
    setPage(0);
  }, []);
  const [receipt, setReceipt] = useState(null);
  const go = useCallback((t) => {
    navigate(TAB_PATHS[t] || "/");
    setPage(0);
    setFilter("");
    setTableFilter("All");
    setTableTerm("");
  }, []);
  // Browser back/forward changes the route; never carry a stale page number across screens.
  useEffect(() => {
    setPage(0);
    setTableTerm("");
  }, [tab, billTab]);
  const { run, busy, error } = useAction();
  const feedKey = "staff:" + tenant + ":" + role;
  const [recentEvents, setRecentEvents] = useState([]);
  const onEvent = useCallback(
    (event) => setRecentEvents((previous) => [...previous.slice(-15), event]),
    [],
  );
  const q = useFeed(
    feedKey,
    async () => {
      const data = await call(
        pagePath(
          kitchen ? "/staff/kitchen/page" : "/staff/activity/page",
          0,
          kitchen ? {} : { section: "desk", size: "25" },
        ),
      );
      return kitchen ? data : { ...data, desk: true };
    },
    user.accessToken,
    "/topic/" + (kitchen ? "kitchen/" : admin ? "admin/" : "floor/") + tenant,
    undefined,
    0,
    true,
    { onEvent },
  );
  // Exactly one socket; current page uses the same invalidation prefix.
  const floorTab =
    tab === "Tables" || (tab === "Bills" && billTab === "requests");
  const billQueue = tab === "Bills" && billTab === "requests";
  const reuse =
    page === 0 && ((tab === "Home" && !filter) || tab === "Requests");
  const apiPath = kitchen
    ? "/staff/kitchen/page"
    : floorTab
      ? billQueue
        ? "/staff/bills/requests/page"
        : "/staff/floor/page"
      : "/staff/activity/page";
  const params = kitchen
    ? { filter }
    : floorTab
      ? billQueue
        ? { size: "10", search: tableTerm }
        : { filter: tableFilter, size: "10", search: tableTerm }
      : {
          section: tab === "Requests" ? "requests" : "orders",
          filter: tab === "Requests" ? "" : filter,
        };
  const viewQuery = usePagedQuery(
    ["feed", feedKey, "view", apiPath],
    call,
    apiPath,
    page,
    params,
    {
      enabled:
        q.bootstrapped &&
        !reuse &&
        (tab === "Home" || tab === "Requests" || floorTab),
      staleTime: feedStaleTime(q.live),
      refetchInterval: (query) =>
        feedInterval(q.live, query.state.error?.status),
      refetchIntervalInBackground: false,
      refetchOnWindowFocus: !q.live,
      refetchOnReconnect: !q.live,
    },
  );
  const view = reuse ? q : viewQuery;
  const data = view.data || {};
  const {
    orders = [],
    firstOrders = [],
    tables = [],
    requests = [],
    tableCalls = [],
  } = kitchen ? { orders: data.items || [] } : data;
  const stats = q.data?.stats || {};
  const detailed = kitchen
    ? orders[0]?.showFoodStatus !== false
    : q.data?.showFoodStatus !== false;
  const list = useMemo(
    () => [...firstOrders, ...orders],
    [firstOrders, orders],
  );
  const more = kitchen
    ? data.hasNext
    : floorTab
      ? data.hasNext
      : tab === "Requests"
        ? data.moreRequests
        : data.moreOrders;
  const pageRows = floorTab
    ? tables
    : tab === "Requests"
      ? [...requests, ...tableCalls]
      : list;
  useBackFromEmpty(
    view,
    tab === "Home" || tab === "Requests" || floorTab ? page : 0,
    setPage,
    pageRows,
  );
  const refresh = useCallback(
    () => cache.invalidateQueries({ queryKey: ["feed", feedKey] }),
    [feedKey],
  );
  const refreshAfterMutation = useCallback(
    () => (q.live ? Promise.resolve() : refresh()),
    [q.live, refresh],
  );
  const act = (path, method = "POST", data) =>
    run(async () => {
      await call(path, method, data);
      await refreshAfterMutation();
    });
  const paymentCount = stats.paymentRequests || 0;
  const tabs = kitchen
    ? [["Home", ChefHat]]
    : [
        ["Home", Home],
        ["Tables", LayoutGrid],
        ["Requests", Bell],
        ...(admin
          ? [
              ["Bills", ReceiptText],
              ["Settings", SettingsIcon],
            ]
          : []),
      ];
  const showBill = useCallback(
    (bill, sessionId) => {
      cache.setQueryData(["bill-view", tenant, sessionId], bill);
      setReceipt(bill);
    },
    [tenant],
  );
  return (
    <main className="staff-main" data-nav={tabs.length > 1 ? "on" : "off"}>
      <div className="staff-title">
        <div>
          <small>
            {human(role)}
            {admin && q.data && <Subscription data={q.data} compact />}
          </small>
          <h1>
            {kitchen
              ? "Kitchen queue"
              : admin
                ? q.data?.restaurantName || "Restaurant overview"
                : "Waiter station"}
          </h1>
        </div>
        <div className="staff-notification-actions">
          <span className="pill live-pill">
            {q.live ? "● Live" : "● Reconnecting"}
          </span>
          <button
            className="light refresh-button"
            aria-label="Refresh activity"
            disabled={q.isFetching}
            onClick={() => {
              refresh();
              if (!q.live) q.reconnect();
            }}
          >
            <RefreshCw size={18} />
          </button>
          <Notifications
            sound={sound}
            key={tenant + ":" + role + ":" + user.userId}
            storageScope={tenant + ":" + role + ":" + user.userId}
            snapshot={kitchen ? q.data?.items : q.data}
            liveEvents={recentEvents}
            kitchen={kitchen}
            admin={admin}
            navigate={go}
          />
        </div>
      </div>
      {!kitchen && (
        <div className="metrics">
          <button onClick={() => go("Tables")}>
            <span>Occupied tables</span>
            <b>{q.isPending ? "—" : (stats.occupied ?? 0)}</b>
          </button>
          <button onClick={() => go("Tables")}>
            <span>Reserved tables</span>
            <b>{q.isPending ? "—" : (stats.reserved ?? 0)}</b>
          </button>
          <button onClick={() => go("Requests")}>
            <span>Open requests</span>
            <b>{q.isPending ? "—" : (stats.requests ?? 0)}</b>
          </button>
          <button
            className={paymentCount ? "metric-payment" : ""}
            onClick={() =>
              admin ? go("Bills") : (go("Tables"), setTableFilter("Payment"))
            }
          >
            <span>Payment requests</span>
            <b>{q.isPending ? "—" : paymentCount}</b>
          </button>
        </div>
      )}
      <nav className="staff-tabs" aria-label="Team navigation">
        {tabs.map(([t, Icon]) => (
          <button
            key={t}
            className={tab === t ? "active" : "light"}
            aria-current={tab === t ? "page" : undefined}
            onClick={() => go(t)}
          >
            <Icon size={19} />
            {t}
            {t === "Requests" && stats.requests > 0 && (
              <span className="tab-count">
                {q.isPending ? "—" : (stats.requests ?? 0)}
              </span>
            )}
          </button>
        ))}
      </nav>
      <p role="alert">{error || q.error?.message}</p>

      <fieldset disabled={busy}>
        {tab === "Home" && (
          <section>
            <div className="section-heading">
              <div>
                <h2>Current orders</h2>
                <p>{list.length} tickets in this page</p>
              </div>
              <select
                aria-label="Filter orders"
                value={filter}
                onChange={(e) => {
                  setFilter(e.target.value);
                  setPage(0);
                }}
              >
                <option value="">Active orders</option>
                {(!detailed
                  ? kitchen
                    ? []
                    : ["PENDING", "SERVED", "CANCELLED"]
                  : kitchen
                    ? ["PLACED", "PREPARING", "READY"]
                    : [
                        "PENDING",
                        "PLACED",
                        "PREPARING",
                        "READY",
                        "SERVED",
                        "CANCELLED",
                      ]
                ).map((s) => (
                  <option key={s} value={s}>
                    {statusText(s, detailed)}
                  </option>
                ))}
              </select>
            </div>
            <QueryState query={view} label="Loading orders…">
              <div className="cards">
                {list.map((o) => (
                  <Ticket
                    key={o.id}
                    order={o}
                    role={role}
                    act={act}
                    showFoodStatus={detailed}
                  />
                ))}
              </div>
              {!list.length && (
                <article className="empty">
                  <ChefHat size={40} />
                  <h3>No orders here</h3>
                </article>
              )}
              <Pager
                page={page}
                setPage={setPage}
                more={more}
                busy={view.isFetching}
                count={list.length}
              />
            </QueryState>
          </section>
        )}
        {tab === "Bills" && admin && billTab !== "view" && (
          <nav className="seg" aria-label="Billing sections">
            <button
              className={billTab === "requests" ? "active" : "light"}
              aria-current={billTab === "requests" ? "page" : undefined}
              onClick={() => navigate("/bills")}
            >
              Payment requests
              {paymentCount > 0 && (
                <span className="tab-count">{paymentCount}</span>
              )}
            </button>
            <button
              className={billTab === "history" ? "active" : "light"}
              aria-current={billTab === "history" ? "page" : undefined}
              onClick={() => navigate("/bills/history")}
            >
              Bill history
            </button>
          </nav>
        )}
        {floorTab && (
          <TableSearch
            key={tab}
            value={tableTerm}
            onChange={searchTables}
            busy={view.isFetching}
          />
        )}
        {floorTab && (
          <QueryState
            query={view}
            label={billQueue ? "Loading payment requests…" : "Loading tables…"}
          >
            <Tables
              tables={tables}
              requests={requests}
              tableCalls={tableCalls}
              orders={q.data?.orders || orders}
              firstOrders={firstOrders}
              call={call}
              refresh={refreshAfterMutation}
              admin={admin}
              onBill={showBill}
              showFoodStatus={detailed}
              filter={billQueue ? "Payment" : tableFilter}
              setFilter={(f) => {
                setTableFilter(f);
                setPage(0);
              }}
              billingOnly={billQueue}
              sessionActivity={data.sessionActivity}
              feedKey={feedKey}
              live={q.live}
            />
            <Pager
              page={page}
              setPage={setPage}
              more={more}
              busy={view.isFetching}
              count={tables.length}
            />
          </QueryState>
        )}
        {tab === "Requests" && (
          <QueryState query={view} label="Loading service requests…">
            <Requests
              requests={requests}
              tableCalls={tableCalls}
              tables={tables}
              act={act}
            />
            <Pager
              page={page}
              setPage={setPage}
              more={more}
              busy={view.isFetching}
              count={pageRows.length}
            />
          </QueryState>
        )}
        <Suspense fallback={<Loading label="Loading…" rows={2} />}>
          {tab === "Settings" && admin && (
            <Settings
              sound={sound}
              user={user}
              call={call}
              tables={tables}
              refresh={refreshAfterMutation}
              onSignout={onSignout}
              subscription={q.data}
              live={q.live}
            />
          )}
          {tab === "Bills" && admin && billTab === "history" && (
            <Bills
              call={call}
              page={page}
              setPage={setPage}
              feedKey={feedKey}
              live={q.live}
            />
          )}
          {tab === "Bills" && admin && billTab === "view" && viewId && (
            <BillPage
              tenant={tenant}
              key={viewId}
              sessionId={viewId}
              call={call}
              onTables={() => go("Tables")}
              onHistory={() => navigate("/bills/history")}
            />
          )}
        </Suspense>
      </fieldset>
      {admin && receipt && (
        <ReceiptPopup
          tenant={tenant}
          call={call}
          bill={receipt}
          close={() => setReceipt(null)}
        />
      )}
    </main>
  );
}
