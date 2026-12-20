import { test } from "node:test";
import assert from "node:assert/strict";
import { upiLink } from "../src/guest/core/upi.js";
const bill = {
  id: "82-67",
  upiId: "cafe@bank",
  restaurantName: "Cafe & Co",
  currency: "INR",
  billNumber: "RV-123",
  balanceDue: 92.3,
};
test("UPI uses the current balance, name and bill reference", () => {
  const u = new URL(upiLink(bill));
  assert.equal(u.protocol, "upi:");
  assert.equal(u.searchParams.get("am"), "92.30");
  assert.equal(u.searchParams.get("pn"), "Cafe & Co");
  assert.equal(u.searchParams.get("pa"), bill.upiId);
  assert.equal(u.searchParams.get("tr"), "8267");
});
test("suppress invalid or paid UPI intents", () => {
  for (const patch of [
    { balanceDue: 0 },
    { paid: true },
    { currency: "USD" },
    { upiId: "a@b&am=10" },
    { id: null },
    { balanceDue: "invalid" },
  ])
    assert.equal(upiLink({ ...bill, ...patch }), null);
});
