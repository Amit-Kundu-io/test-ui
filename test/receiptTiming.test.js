import test from "node:test";
import assert from "node:assert/strict";
import { reusable, refreshDelay } from "../src/sessionTiming.js";
import { templateKey, cleanTemplate } from "../src/staff/template.js";
const now = Date.UTC(2026, 1, 1);
const pair = {
  accessToken: "demo",
  refreshToken: "demo",
  role: "WAITER",
  restaurantId: "r",
  userId: "w",
  accessTokenExpiresInSeconds: 900,
  expiresAt: new Date(now + 900000).toISOString(),
  refreshTokenExpiresAt: new Date(now + 86400000).toISOString(),
};
test("reload keeps the remaining lifetime instead of restarting the timer", () => {
  assert.ok(reusable(pair, now + 600000));
  assert.equal(refreshDelay(pair, now + 600000), 270000);
});
test("expired and near-expiry credentials require refresh", () => {
  for (const offset of [870000, 900000, 910000])
    assert.equal(reusable(pair, now + offset), false);
  assert.equal(
    reusable(
      { ...pair, refreshTokenExpiresAt: new Date(now - 1).toISOString() },
      now,
    ),
    false,
  );
});
test("incomplete and platform sessions cannot skip validation", () => {
  for (const patch of [
    { accessToken: "" },
    { role: "SUPER_ADMIN" },
    { expiresAt: "bad" },
    { restaurantId: "" },
  ])
    assert.ok(!reusable({ ...pair, ...patch }, now));
});
test("printer profiles are scoped per restaurant and constrained", () => {
  assert.notEqual(templateKey("a"), templateKey("b"));
  const p = cleanTemplate({
    width: 58,
    layout: "compact",
    phone: " 123 ",
    footer: "y".repeat(190),
    total: 1,
  });
  assert.equal(p.width, 58);
  assert.equal(p.layout, "compact");
  assert.equal(p.phone, "123");
  assert.equal(p.footer.length, 160);
  assert.equal(p.total, undefined);
  assert.equal(cleanTemplate({ width: 124 }).width, 80);
});
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";
test("thermal layouts escape customer content and keep authoritative totals", async () => {
  const server = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: "custom",
    configFile: false,
  });
  try {
    const { Slip } = await server.ssrLoadModule("/src/staff/Receipt.jsx");
    for (const [width, layout] of [
      [58, "compact"],
      [80, "classic"],
    ]) {
      const p = cleanTemplate({
        width,
        layout,
        footer: "<script>unsafe</script>",
      });
      const b = {
        restaurantName: "Cafe",
        billNumber: "A123",
        tableName: "Table 4",
        issuedAt: now,
        items: [{ quantity: 2, name: "Tea", unitPrice: 40, amount: 80 }],
        subtotal: 80,
        paid: true,
        currency: "INR",
        total: 84,
        paidAmount: 84,
        tax: 4,
        taxBasisPoints: 500,
      };
      const result = renderToStaticMarkup(React.createElement(Slip, { p, b }));
      assert.ok(result.includes('data-paper="' + width + '"'));
      assert.ok(
        result.includes("84.00") &&
          result.includes("Tea") &&
          result.includes("PAID"),
      );
      assert.ok(result.includes("&lt;script&gt;"));
      assert.ok(!result.includes("<script>"));
    }
  } finally {
    await server.close();
  }
});
