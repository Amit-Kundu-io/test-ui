import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import { DESIGNS } from "../src/guest/designs/registry.js";
const noop = () => {};
const menu = {
  restaurantId: "tenant-one",
  restaurantName: "Sample Kitchen",
  tableName: "Table 2",
  currency: "INR",
  categories: [{ id: "main", name: "Mains" }],
  items: [
    {
      id: "dish",
      name: "Paneer tikka",
      description: "Grilled",
      categoryId: "main",
      price: 120,
      diet: "VEG",
      available: true,
    },
    {
      id: "not",
      name: "Out of stock dish",
      categoryId: "main",
      price: 100,
      diet: "VEG",
      available: false,
    },
  ],
  loyaltyEnabled: true,
  loyaltySpendPerPoint: 100,
  requireOrderCode: false,
  showFoodStatus: true,
};
const quote = {
  items: [{ name: "Paneer tikka", unitPrice: 120, quantity: 1 }],
  subtotal: 120,
};
const receipt = {
  items: [{ name: "Paneer tikka", quantity: 1, amount: 120 }],
  billNumber: "B-1",
  currency: "INR",
  subtotal: 120,
  tax: 6,
  total: 126,
  balanceDue: 0,
  paid: true,
  loyaltyEarned: 1,
};
const baseSession = {
  pending: false,
  active: true,
  busy: false,
  feed: {
    live: true,
    data: {
      orders: [{ ...quote, id: "o1", status: "PREPARING" }],
      summary: { estimatedTotal: 126, currency: "INR" },
      requests: [],
      bill: null,
    },
  },
  send: noop,
  save: noop,
  claim: noop,
};
const vm = {
  menu,
  tab: "home",
  cart: { dish: 1 },
  count: 1,
  total: 120,
  go: noop,
  adjust: noop,
  submit: noop,
  session: baseSession,
  query: {},
  requests: [],
  canRequestWater: true,
  callWater: noop,
  callWaiter: noop,
  notify: noop,
  clearNotice: noop,
};
const locations = {
  CUSTOM_CAFE: "cafe-basket",
  CUSTOM_ROYAL: "royal-sidebar",
  CUSTOM_STREET: "street-dock",
};
test("independent modules render 9 guest states each with correct service and order actions", async () => {
  const vite = await createServer({
    server: { middlewareMode: true, ws: false, hmr: false },
    appType: "custom",
    logLevel: "error",
  });
  try {
    const { default: AssignedDesign } = await vite.ssrLoadModule(
      "/src/staff/AssignedDesign.jsx",
    );
    const assignment = renderToStaticMarkup(
      React.createElement(AssignedDesign, { design: "CUSTOM_CAFE" }),
    );
    assert.match(assignment, /CUSTOM_CAFE/);
    assert.match(assignment, /Managed by Super Admin/);
    assert.doesNotMatch(assignment, /<button|<input|<select|<textarea/);
    for (const d of DESIGNS.filter((d) => Object.hasOwn(locations, d.id))) {
      const path = {
        CUSTOM_CAFE: "cafe",
        CUSTOM_ROYAL: "royal",
        CUSTOM_STREET: "street",
      }[d.id];
      const { default: Design } = await vite.ssrLoadModule(
        "/src/guest/designs/" + path + "/index.jsx",
      );
      const render = (tab, session = baseSession, extra = {}) =>
        renderToStaticMarkup(
          React.createElement(Design, {
            vm: {
              ...vm,
              menu: { ...menu, themeStyle: d.id },
              tab,
              session,
              ...extra,
            },
          }),
        );
      const home = render("home");
      assert.match(home, new RegExp('data-design="' + d.id + '"'));
      assert.match(home, new RegExp(locations[d.id]));
      assert.match(home, /Paneer tikka/);
      assert.match(home, /Add Paneer tikka/);
      assert.match(home, /Remove Paneer tikka/);
      assert.match(home, /Call waiter/i);
      assert.match(home, /Water/);
      assert.doesNotMatch(home, /Out of stock dish/);
      const cart = render("cart");
      assert.match(cart, /Place order/);
      assert.match(cart, /Kitchen note/);
      assert.match(cart, /120/);
      assert.match(
        render("cart", baseSession, { blocked: true }),
        /disabled=""[^>]*>.*?Place order/s,
      );
      const pay = render("payment");
      assert.match(pay, /Request payment/);
      assert.match(pay, /Earn dining rewards/);
      assert.match(pay, /preparing/i);
      assert.doesNotMatch(
        render("payment", baseSession, {
          menu: { ...menu, showFoodStatus: false, loyaltyEnabled: false },
        }),
        /preparing|Earn dining rewards/i,
      );
      const pending = {
        ...baseSession,
        pending: true,
        active: false,
        visit: { state: "PENDING", quote, confirmationCode: "12345678" },
        pendingQuery: {},
      };
      const submitted = render("payment", pending);
      assert.match(submitted, /Order sent to staff/);
      assert.match(submitted, /Your submitted order/);
      assert.doesNotMatch(submitted, /12345678/);
      assert.match(
        render("payment", pending, {
          menu: { ...menu, requireOrderCode: true },
        }),
        /12345678/,
      );
      const paid = { ...baseSession, feed: { data: { bill: receipt } } };
      const bill = render("payment", paid);
      assert.match(bill, /Print receipt/);
      assert.match(bill, /End visit/);
      assert.match(bill, /Paid in full/);
      assert.doesNotMatch(
        render("payment", {
          ...paid,
          feed: { data: { bill: { ...receipt, paid: false } } },
        }),
        /End visit/,
      );
      assert.match(
        render("payment", { ...baseSession, active: false }),
        /Join visit/,
      );
      assert.match(
        render("payment", {
          ...baseSession,
          feed: { error: { status: 401, message: "Expired" } },
        }),
        /Clear expired visit/,
      );
      assert.match(
        render("payment", { ...baseSession, feed: {} }),
        /Loading orders/,
      );
    }
  } finally {
    await vite.close();
  }
});
