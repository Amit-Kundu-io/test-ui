import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DESIGNS,
  LEGACY,
  resolveDesign,
  validCustomKey,
} from "../src/guest/designs/registry.js";
import {
  cartLines,
  cartSubtotal,
  orderDraft,
} from "../src/guest/core/cartModel.js";
import {
  checkoutDetails,
  paymentStage,
} from "../src/guest/core/checkoutModel.js";
test("registry resolves only compiled module keys; unknown values use legacy", () => {
  assert.ok(DESIGNS.length >= 3);
  assert.equal(new Set(DESIGNS.map((d) => d.id)).size, DESIGNS.length);
  for (const d of DESIGNS) {
    assert.ok(validCustomKey(d.id));
    assert.equal(resolveDesign(d.id), d);
    assert.equal(typeof d.load, "function");
  }
  for (const id of [
    "MODERN",
    "LUXURY",
    "CUSTOM_FUTURE",
    "../royal/index.jsx",
    "https://evil.invalid/a.js",
    "constructor",
    "__proto__",
    undefined,
  ]) {
    assert.equal(resolveDesign(id), LEGACY);
  }
  for (const id of [
    "CUSTOM_",
    "CUSTOM__",
    "CUSTOM_a",
    "CUSTOM_1234567890",
    "CUSTOM_../test",
    null,
  ])
    assert.equal(validCustomKey(id), false);
  assert.equal(validCustomKey("CUSTOM_BISTRO9"), true);
});
test("all designs calculate cart cents and build the same order payload", () => {
  const menu = {
    items: [
      { id: "a", available: true, price: 1.15 },
      { id: "b", available: true, price: 1.1 },
      { id: "no", available: false, price: 100 },
      { id: "invalid", available: true, price: 20 },
    ],
  };
  const cart = { a: 3, b: 2, no: 1, invalid: 21, unknown: 3 };
  const lines = cartLines(menu, cart);
  assert.deepEqual(
    lines.map((x) => x.id),
    ["a", "b"],
  );
  assert.equal(cartSubtotal(lines, cart), 5.65);
  assert.deepEqual(orderDraft(lines, cart, "note"), {
    note: "note",
    items: [
      { menuItemId: "a", quantity: 3 },
      { menuItemId: "b", quantity: 2 },
    ],
  });
  assert.equal(orderDraft(lines, cart, "x".repeat(501)).note.length, 500);
});
test("loyalty input is normalized and optional; hidden stale fields are never submitted", () => {
  const form = { name: "  Amit  ", phone: "+91 98765 43210", redeem: true };
  assert.deepEqual(checkoutDetails(true, true, form).body, {
    name: "Amit",
    phone: "+919876543210",
    redeem: true,
  });
  assert.equal(checkoutDetails(true, true, form).valid, true);
  assert.equal(
    checkoutDetails(true, true, { ...form, name: " " }).valid,
    false,
  );
  assert.equal(
    checkoutDetails(true, true, { ...form, phone: "12345" }).valid,
    false,
  );
  assert.equal(
    checkoutDetails(true, true, { ...form, name: "x".repeat(101) }).valid,
    false,
  );
  for (const enabled of [true, false]) {
    assert.deepEqual(checkoutDetails(enabled, false, form).body, {});
  }
  assert.deepEqual(checkoutDetails(false, true, form).body, {});
});
test("pending orders, inactive visit, errors, loading, receipt and checkout use a shared state machine", () => {
  const states = [
    [{ pending: true, active: true, feed: { data: { bill: {} } } }, "pending"],
    [{ pending: false, active: false, feed: {} }, "empty"],
    [
      { active: true, feed: { error: { status: 401 }, data: { bill: {} } } },
      "error",
    ],
    [{ active: true, feed: {} }, "loading"],
    [{ active: true, feed: { data: { bill: { paid: true } } } }, "receipt"],
    [{ active: true, feed: { data: {} } }, "checkout"],
  ];
  for (const [session, expected] of states)
    assert.equal(paymentStage(session), expected);
});
