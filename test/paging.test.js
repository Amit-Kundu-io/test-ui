import test from "node:test";
import assert from "node:assert/strict";
import { pageItems } from "../src/guest/core/useLocalPage.js";
import { paymentForTable } from "../src/staff/billingModel.js";
import { createServer } from "vite";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
test("guest local page windows cover every item once, including an exact boundary", () => {
  const rows = Array.from({ length: 53 }, (_, i) => i);
  const pages = [0, 1, 2].map((p) => pageItems(rows, p, 25));
  assert.deepEqual(
    pages.flatMap((p) => p.items),
    rows,
  );
  assert.deepEqual(
    pages.map((p) => p.more),
    [true, true, false],
  );
  assert.equal(pageItems(rows.slice(0, 50), 1, 25).more, false);
  assert.equal(pageItems([], 3, 25).page, 0);
  assert.equal(pageItems(rows, 99, 25).page, 2);
});
test("billing excludes empty, cancelled, other-session and resolved requests", () => {
  const t = { id: "t", sessionId: "s", occupied: true };
  const req = { sessionId: "s", type: "REQUEST_BILL", status: "OPEN" };
  const served = { sessionId: "s", status: "SERVED", subtotal: 100 };
  assert.equal(paymentForTable(t, [req], []).requested, false);
  assert.equal(
    paymentForTable(t, [req], [{ ...served, status: "CANCELLED" }]).requested,
    false,
  );
  assert.equal(
    paymentForTable(t, [req], [{ ...served, sessionId: "other" }]).requested,
    false,
  );
  assert.equal(
    paymentForTable(t, [{ ...req, status: "RESOLVED" }], [served]).requested,
    false,
  );
  assert.equal(
    paymentForTable({ ...t, occupied: false }, [req], [served]).requested,
    false,
  );
  assert.deepEqual(
    paymentForTable(t, [req], [{ ...served, status: "PREPARING" }]),
    { requested: true, ready: false },
  );
  assert.deepEqual(paymentForTable(t, [req], [served]), {
    requested: true,
    ready: true,
  });
});
test("actual queue markup hides empty tables, shows eligible bill actions, and loading is not empty", async () => {
  const vite = await createServer({
    server: { middlewareMode: true, ws: false, hmr: false },
    appType: "custom",
    logLevel: "error",
  });
  try {
    const { default: Tables } = await vite.ssrLoadModule(
      "/src/staff/Tables.jsx",
    );
    const { Loading, Pager, pagePath } = await vite.ssrLoadModule(
      "/src/components/Paging.jsx",
    );
    assert.equal(
      pagePath("/staff/menu/items/page", 2, { search: "A & B" }),
      "/staff/menu/items/page?page=2&size=25&search=A+%26+B",
    );
    const props = {
      tables: [
        {
          id: "empty",
          name: "Empty table",
          enabled: true,
          occupied: false,
          capacity: 2,
        },
        {
          id: "real",
          name: "Requested table",
          enabled: true,
          occupied: true,
          sessionId: "s",
          capacity: 4,
        },
      ],
      requests: [
        { id: "r", sessionId: "s", type: "REQUEST_BILL", status: "OPEN" },
      ],
      orders: [
        {
          id: "o",
          sessionId: "s",
          status: "SERVED",
          items: [{ name: "Paneer", quantity: 1 }],
        },
      ],
      firstOrders: [],
      tableCalls: [],
      admin: true,
      filter: "Payment",
      billingOnly: true,
    };
    const render = (p) => renderToStaticMarkup(React.createElement(Tables, p));
    const result = render(props);
    assert.match(result, /Requested table/);
    assert.match(result, /Create payment slip/);
    assert.doesNotMatch(result, /Empty table|Open table|Reissue code/);
    assert.doesNotMatch(
      render({ ...props, orders: [] }),
      /Create payment slip|Requested table/,
    );
    const loading = renderToStaticMarkup(
      React.createElement(Loading, { label: "Loading dishes…" }),
    );
    assert.match(loading, /role="status"/);
    assert.match(loading, /restova-skeleton/);
    const pager = renderToStaticMarkup(
      React.createElement(Pager, { page: 1, more: false, setPage: () => {} }),
    );
    assert.match(pager, /Page 2/);
    assert.match(pager, /disabled=""/);
  } finally {
    await vite.close();
  }
});

test("server aggregate session activity supports bill eligibility without loading order line items", () => {
  const table = { sessionId: "s", occupied: true };
  const req = [{ sessionId: "s", type: "REQUEST_BILL", status: "OPEN" }];
  assert.deepEqual(
    paymentForTable(table, req, [], { rounds: 3, unfinished: 0 }),
    { requested: true, ready: true },
  );
  assert.deepEqual(
    paymentForTable(table, req, [], { rounds: 3, unfinished: 1 }),
    { requested: true, ready: false },
  );
});
