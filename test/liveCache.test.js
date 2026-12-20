import test from "node:test";
import assert from "node:assert/strict";
import { QueryClient } from "@tanstack/react-query";
import { patchFeed, parseLive, applyLive } from "../src/core/liveCache.js";

const scope = "staff:restaurant:RESTAURANT_ADMIN";
const root = ["feed", scope, 0];
const view = (path, params = {}, page = 0) => [
  "feed",
  scope,
  "view",
  path,
  page,
  params,
];
const stats = { occupied: 1, reserved: 0, requests: 0, paymentRequests: 0 };
const blank = {
  orders: [],
  firstOrders: [],
  requests: [],
  tableCalls: [],
  moreOrders: false,
  moreRequests: false,
  stats,
};
const table = {
  id: "t",
  name: "Table 1",
  enabled: true,
  occupied: true,
  sessionId: "s",
};
const pending = {
  id: "p",
  tableId: "t",
  tableName: "Table 1",
  createdAt: "2026-12-19T10:00:00Z",
  quote: { items: [] },
};
const order = {
  id: "o",
  sessionId: "s",
  status: "PLACED",
  createdAt: "2026-12-19T10:01:00Z",
  items: [],
};
const payment = {
  id: "r",
  sessionId: "s",
  status: "OPEN",
  type: "REQUEST_BILL",
  createdAt: "2026-12-19T10:02:00Z",
};
const floor = {
  tables: [table],
  firstOrders: [],
  requests: [],
  tableCalls: [],
  sessionActivity: { s: { rounds: 1, unfinished: 1 } },
  page: 0,
  size: 10,
  hasNext: false,
};
const event = (change = {}) => ({
  kind: "floor",
  cause: "ORDER",
  tableId: "t",
  sessionId: "s",
  sessionClosed: false,
  order,
  floor,
  stats,
  ...change,
});
function apply(key, data, e) {
  const result = patchFeed(key, data, e);
  assert.equal(result.reload, false);
  return result.data;
}

test("first-order approval removes proposal, inserts order, and patches accurate stats without GET", () => {
  const e = event({ cause: "PROPOSAL" });
  const result = apply(root, { ...blank, firstOrders: [pending] }, e);
  assert.deepEqual(result.orders, [order]);
  assert.deepEqual(result.firstOrders, []);
  assert.deepEqual(result.stats, stats);
});

test("status workflow changes active order and kitchen, then removes served order", () => {
  const key = view("/staff/activity/page", { section: "orders" });
  let d = { ...blank, orders: [order] };
  for (const status of ["PREPARING", "READY"]) {
    d = apply(key, d, event({ order: { ...order, status } }));
    assert.equal(d.orders[0].status, status);
  }
  d = apply(key, d, event({ order: { ...order, status: "SERVED" } }));
  assert.deepEqual(d.orders, []);
  const kitchen = ["feed", "staff:restaurant:KITCHEN", 0];
  const served = apply(
    kitchen,
    { items: [order], hasNext: false },
    { kind: "kitchen", order: { ...order, status: "SERVED" } },
  );
  assert.deepEqual(served.items, []);
});

test("simple approval is visible in completed filter and leaves active list immediately", () => {
  const served = { ...order, status: "SERVED" };
  const e = event({ cause: "PROPOSAL", order: served });
  const d = apply(
    view("/staff/activity/page", { section: "orders" }),
    { ...blank, firstOrders: [pending] },
    e,
  );
  assert.deepEqual(d.orders, []);
  assert.deepEqual(d.firstOrders, []);
  const completed = apply(
    view("/staff/activity/page", { section: "orders", filter: "SERVED" }),
    blank,
    e,
  );
  assert.deepEqual(completed.orders, [served]);
});

test("payment request is inserted into actual bill queue and updates table counts", () => {
  const e = event({
    cause: "REQUEST",
    order: null,
    floor: {
      ...floor,
      requests: [payment],
      sessionActivity: { s: { rounds: 1, unfinished: 0 } },
    },
    stats: { ...stats, paymentRequests: 1 },
  });
  const result = apply(
    view("/staff/bills/requests/page", { size: "10" }),
    { ...floor, tables: [], sessionActivity: {} },
    e,
  );
  assert.deepEqual(result.tables, [table]);
  assert.deepEqual(result.requests, [payment]);
  assert.equal(result.sessionActivity.s.unfinished, 0);
  assert.equal(apply(root, blank, e).stats.paymentRequests, 1);
});

test("bill creation removes table from payment queue and closes old session orders", () => {
  const closed = { ...table, occupied: false, sessionId: null };
  const e = event({
    cause: "BILL",
    sessionClosed: true,
    order: null,
    floor: { ...floor, tables: [closed], sessionActivity: {} },
  });
  const result = apply(
    view("/staff/bills/requests/page", { size: "10" }),
    { ...floor, requests: [payment] },
    e,
  );
  assert.deepEqual(result.tables, []);
  assert.deepEqual(result.requests, []);
  assert.deepEqual(
    apply(root, { ...blank, orders: [order], requests: [payment] }, e).orders,
    [],
  );
  assert.equal(
    patchFeed(["feed", scope, "bill-history", 0, {}], { items: [] }, e).reload,
    true,
  );
});

test("unrelated history and menu queries are not fetched on order events", () => {
  const cache = new QueryClient();
  cache.setQueryData(root, blank);
  const history = ["feed", scope, "bill-history", 0, {}];
  cache.setQueryData(history, { items: [] });
  cache.setQueryData(["menu", "qr"], { items: [] });
  let reloads = 0;
  applyLive(cache, ["feed", scope], event(), () => reloads++);
  assert.equal(reloads, 0);
  assert.deepEqual(cache.getQueryData(root).orders, [order]);
  assert.equal(cache.getQueryState(history).isInvalidated, false);
  assert.equal(cache.getQueryState(["menu", "qr"]).isInvalidated, false);
  cache.clear();
});

test("guest visit and pending approval use exact snapshots, and malformed frames resync", () => {
  const visit = {
    orders: [order],
    requests: [payment],
    summary: { estimatedTotal: 10 },
    bill: null,
  };
  assert.deepEqual(
    apply(
      ["feed", "guest:s", 0],
      { orders: [] },
      { kind: "visit", data: visit },
    ),
    visit,
  );
  const approved = { requestId: "p", state: "APPROVED", sessionId: "s" };
  assert.deepEqual(
    apply(
      ["feed", "pending:p", 0],
      { state: "PENDING" },
      { kind: "pending", data: approved },
    ),
    approved,
  );
  assert.equal(parseLive("sync").kind, "sync");
  assert.equal(parseLive("{invalid").kind, "sync");
  assert.equal(parseLive(JSON.stringify(event())).kind, "floor");
});

test("partial first page accepts a new newest order without refetching unknown tail", () => {
  const orders = Array.from({ length: 25 }, (_, i) => ({
    ...order,
    id: "old" + i,
    createdAt: new Date(1700000000000 - i * 1000).toISOString(),
  }));
  const d = apply(root, { ...blank, orders, moreOrders: true }, event());
  assert.equal(d.orders.length, 25);
  assert.equal(d.orders[0].id, "o");
  assert.equal(d.moreOrders, true);
});

test("partial page removals refresh only when the next row cannot be reconstructed", () => {
  const rows = Array.from({ length: 25 }, (_, i) => ({
    ...order,
    id: i === 0 ? "o" : "old" + i,
    createdAt: new Date(1700000000000 - i * 1000).toISOString(),
  }));
  const e = event({ order: { ...order, status: "SERVED" } });
  assert.equal(
    patchFeed(
      view("/staff/activity/page", { section: "orders" }),
      { ...blank, orders: rows, moreOrders: true },
      e,
    ).reload,
    true,
  );
  assert.equal(
    patchFeed(
      view("/staff/floor/page", { size: "10" }, 1),
      { ...floor, tables: [], hasNext: true },
      event(),
    ).reload,
    true,
  );
});

test("inactive stale pages stay invalidated until loaded again", async () => {
  const cache = new QueryClient();
  const key = view("/staff/activity/page", { section: "orders" }, 1);
  cache.setQueryData(key, { ...blank, orders: [] });
  applyLive(cache, ["feed", scope], event(), () =>
    assert.fail("inactive shouldn't fetch"),
  );
  assert.equal(cache.getQueryState(key).isInvalidated, true);
  applyLive(cache, ["feed", scope], event(), () =>
    assert.fail("inactive shouldn't fetch"),
  );
  assert.equal(cache.getQueryState(key).isInvalidated, true);
  cache.clear();
});

test("admin bill history receives issue and payment updates directly", () => {
  const key = ["feed", scope, "bill-history", 0, {}];
  const bill = {
    id: "bill1",
    sessionId: "s",
    issuedAt: "2026-12-19T10:03:00Z",
    paid: false,
    balanceDue: 126,
  };
  let data = apply(
    key,
    { items: [], size: 25, hasNext: false },
    event({ cause: "BILL", bill }),
  );
  assert.deepEqual(data.items, [bill]);
  const paid = { ...bill, paid: true, balanceDue: 0 };
  data = apply(key, data, event({ cause: "BILL", bill: paid }));
  assert.deepEqual(data.items, [paid]);
});

test("connected active React Query observer gets a cache update with zero HTTP loads", async () => {
  const { QueryObserver } = await import("@tanstack/react-query");
  const cache = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  });
  let gets = 0;
  const observer = new QueryObserver(cache, {
    queryKey: root,
    queryFn: async () => {
      gets++;
      return blank;
    },
  });
  const stop = observer.subscribe(() => {});
  await observer.refetch();
  const before = gets;
  applyLive(cache, ["feed", scope], event(), () =>
    assert.fail("ordinary event must not refetch"),
  );
  assert.equal(gets, before);
  assert.equal(observer.getCurrentResult().data.orders[0].id, "o");
  stop();
  cache.clear();
});

test("full private guest snapshot replaces an initial in-flight HTTP response", async () => {
  const cache = new QueryClient();
  const key = ["feed", "guest:s", 0];
  let resolve;
  const read = cache
    .fetchQuery({
      queryKey: key,
      queryFn: () => new Promise((r) => (resolve = r)),
    })
    .catch(() => null);
  const visit = {
    orders: [order],
    requests: [],
    summary: { estimatedTotal: 120 },
    bill: null,
  };
  applyLive(cache, ["feed", "guest:s"], { kind: "visit", data: visit }, () =>
    assert.fail("snapshot needs no GET"),
  );
  resolve({ orders: [] });
  await read;
  assert.deepEqual(cache.getQueryData(key), visit);
  cache.clear();
});

test("one action policy supports the detailed workflow and approval-only mode", async () => {
  const { nextOrderAction } = await import("../src/staff/orderActions.js");
  assert.equal(
    nextOrderAction("PENDING", "RESTAURANT_ADMIN", false).target,
    "PLACED",
  );
  assert.equal(nextOrderAction("SERVED", "RESTAURANT_ADMIN", false), null);
  assert.equal(nextOrderAction("PENDING", "WAITER", true).target, "PLACED");
  assert.equal(nextOrderAction("PLACED", "KITCHEN", true).target, "PREPARING");
  assert.equal(nextOrderAction("PREPARING", "KITCHEN", true).target, "READY");
  assert.equal(nextOrderAction("READY", "WAITER", true).target, "SERVED");
  assert.equal(nextOrderAction("READY", "KITCHEN", true), null);
});

test("tab revisit uses fresh live cache; explicit invalidation still reconciles", async () => {
  const { QueryObserver } = await import("@tanstack/react-query");
  const { feedStaleTime } = await import("../src/core/network.js");
  const cache = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  let gets = 0;
  const key = view("/staff/activity/page", { section: "orders" });
  const options = {
    queryKey: key,
    queryFn: async () => {
      gets++;
      return blank;
    },
    staleTime: feedStaleTime(true),
  };
  await cache.fetchQuery(options);
  // Simulate leaving for a long time, then remounting the orders tab.
  cache.setQueryData(key, blank, { updatedAt: Date.now() - 3600000 });
  let observer = new QueryObserver(cache, options);
  let stop = observer.subscribe(() => {});
  assert.equal(gets, 1);
  stop();
  await cache.invalidateQueries({ queryKey: key, refetchType: "none" });
  observer = new QueryObserver(cache, options);
  stop = observer.subscribe(() => {});
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(gets, 2);
  stop();
  cache.clear();
});

test("payment requests and order status changes never insert history rows", () => {
  const key = ["feed", scope, "bill-history", 0, {}];
  const data = { items: [], size: 25, hasNext: false };
  for (const cause of ["REQUEST", "ORDER", "PROPOSAL"]) {
    assert.deepEqual(patchFeed(key, data, event({ cause })).data, data);
  }
  assert.equal(
    patchFeed(key, data, event({ cause: "BILL", bill: { id: "invalid" } }))
      .reload,
    true,
  );
});

test("receipt is built from issued bill snapshot without a second request", async () => {
  const { receiptFromBill } = await import("../src/staff/billingModel.js");
  const text = receiptFromBill({
    restaurantName: "Cafe",
    billNumber: "RV-1",
    tableName: "2",
    issuedAt: "2026-12-19T10:00:00Z",
    currency: "INR",
    subtotal: 100,
    tax: 5,
    loyaltyDiscount: 3,
    total: 102,
    paidAmount: 0,
    balanceDue: 102,
    paymentStatus: "UNPAID",
    items: [{ quantity: 1, name: "Dosa", unitPrice: 100, amount: 100 }],
  });
  assert.ok(text.includes("TOTAL: INR 102.00"));
  assert.ok(text.includes("Loyalty discount: 3.00"));
  assert.ok(text.includes("Status: UNPAID"));
});

test("shared desk drops served tickets but retains request alerts and metrics", () => {
  const d = apply(
    root,
    { ...blank, desk: true, orders: [order] },
    event({ order: { ...order, status: "SERVED" } }),
  );
  assert.equal(d.orders.length, 0);
  const next = apply(
    root,
    d,
    event({
      cause: "REQUEST",
      order: null,
      floor: { ...floor, requests: [payment] },
      stats: { ...stats, paymentRequests: 1 },
    }),
  );
  assert.equal(next.stats.paymentRequests, 1);
  assert.equal(next.requests[0].id, payment.id);
});
test("paid event removes outstanding row and leaves read-only history", () => {
  const bill = {
    id: "b",
    sessionId: "s",
    issuedAt: "2026-10-12T00:00:00Z",
    paid: false,
  };
  const data = { items: [bill], hasNext: false, size: 25 };
  const frame = event({ cause: "BILL", bill: { ...bill, paid: true } });
  assert.equal(
    apply(["feed", scope, "outstanding", 0, {}], data, frame).items.length,
    0,
  );
  assert.equal(
    apply(["feed", scope, "bill-history", 0, {}], data, frame).items[0].paid,
    true,
  );
});

test("table search keeps unrelated live orders outside results", () => {
  const data = { ...floor, tables: [], sessionActivity: {} };
  const select = (search) =>
    patchFeed(
      view("/staff/floor/page", { search, filter: "Occupied" }),
      data,
      event(),
    ).data.tables;
  assert.deepEqual(select("TABLE 1"), [table]);
  assert.deepEqual(select("1"), [table]);
  assert.deepEqual(select("patio"), []);
  assert.deepEqual(select(""), [table]);
});
test("renaming a table removes it from searches in both table screens", () => {
  const changed = event({
    cause: "TABLE",
    floor: { ...floor, tables: [{ ...table, name: "Garden" }] },
  });
  assert.equal(
    patchFeed(view("/staff/floor/page", { search: "table" }), floor, changed)
      .data.tables.length,
    0,
  );
  assert.equal(
    patchFeed(
      ["feed", scope, "table-editor", 0, { search: "table" }],
      { items: [table], hasNext: false },
      changed,
    ).data.items.length,
    0,
  );
});
