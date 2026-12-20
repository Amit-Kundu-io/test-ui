import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
import { THEMES } from "../src/guest/themes/catalog.js";
import { guestTheme } from "../src/guest/themes/theme.js";

const el = React.createElement;
const menu = {
  restaurantId: "restaurant-a",
  restaurantName: "Sample Kitchen",
  tableName: "Table 2",
  currency: "INR",
  categories: [{ id: "main", name: "Mains" }],
  items: [
    {
      id: "dish-a",
      name: "Paneer",
      description: "Grilled",
      categoryId: "main",
      price: 120,
      diet: "VEG",
      available: true,
    },
  ],
  loyaltyEnabled: true,
  loyaltySpendPerPoint: 100,
  requireOrderCode: false,
  showFoodStatus: true,
};
const noop = () => {};
const session = {
  pending: false,
  active: true,
  busy: false,
  feed: { data: { orders: [], summary: null, requests: [], bill: null } },
  send: noop,
  callWaiter: noop,
};
test("all 10 themes render menu, cart, checkout, pending and receipt using shared components", async () => {
  const vite = await createServer({
    server: { middlewareMode: true, ws: false, hmr: false },
    appType: "custom",
    logLevel: "error",
  });
  try {
    const { default: ThemeShell } = await vite.ssrLoadModule(
      "/src/guest/themes/ThemeShell.jsx",
    );
    const { default: ThemeMenu } = await vite.ssrLoadModule(
      "/src/guest/themes/ThemeMenu.jsx",
    );
    const { default: Cart } = await vite.ssrLoadModule("/src/guest/Cart.jsx");
    const { default: Payment } = await vite.ssrLoadModule(
      "/src/guest/Payment.jsx",
    );
    const { ICON_PACKS } = await vite.ssrLoadModule(
      "/src/guest/themes/icons.jsx",
    );
    for (const p of THEMES) {
      const theme = guestTheme({ themeStyle: p.id });
      assert.equal(Object.keys(ICON_PACKS[p.iconPack].icons).length, 18);
      assert.ok(Object.values(ICON_PACKS[p.iconPack].icons).every(Boolean));
      const shell = (tab, child, visit = session) =>
        renderToStaticMarkup(
          el(
            ThemeShell,
            {
              theme,
              menu,
              tab,
              go: noop,
              count: 1,
              total: 120,
              session: visit,
              bill: visit.feed?.data?.bill,
              requests: [],
              notify: noop,
            },
            child,
          ),
        );
      const home = shell(
        "home",
        el(ThemeMenu, { menu, cart: { "dish-a": 1 }, adjust: noop }),
      );
      assert.match(home, new RegExp('data-theme="' + p.id + '"'));
      assert.match(home, /Paneer/);
      assert.match(home, /Add Paneer/);
      assert.match(home, /Remove Paneer/);
      assert.match(home, /Call waiter/);
      const cart = shell(
        "cart",
        el(Cart, {
          menu,
          cart: { "dish-a": 1 },
          adjust: noop,
          submit: noop,
          onMenu: noop,
        }),
      );
      assert.match(cart, /Place order/);
      assert.match(cart, /Kitchen note/);
      const payment = shell(
        "payment",
        el(Payment, { menu, session, onMenu: noop }),
      );
      assert.match(payment, /Request payment/);
      assert.match(payment, /Earn dining rewards/);
      const pending = {
        ...session,
        active: false,
        pending: true,
        visit: { state: "PENDING" },
        pendingQuery: {},
      };
      assert.match(
        shell(
          "payment",
          el(Payment, { menu, session: pending, onMenu: noop }),
          pending,
        ),
        /Order sent to staff/,
      );
      const receipt = {
        ...session,
        feed: {
          data: {
            bill: {
              items: [],
              billNumber: "B-1",
              currency: "INR",
              subtotal: 120,
              tax: 6,
              total: 126,
              balanceDue: 0,
              paid: true,
            },
          },
        },
      };
      assert.match(
        shell(
          "payment",
          el(Payment, { menu, session: receipt, onMenu: noop }),
          receipt,
        ),
        /Print receipt/,
      );
    }
  } finally {
    await vite.close();
  }
});
