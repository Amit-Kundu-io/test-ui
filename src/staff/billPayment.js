// The server recalculates the amount and checks the session before issuing the receipt.
export function billPayment(sessionId, preview, method, reference, verified) {
  if (!["CASH", "UPI", "CARD"].includes(method))
    throw new Error("Choose a payment method.");
  if (method !== "CASH" && !reference.trim())
    throw new Error("Add the payment reference.");
  if (verified && (!preview.phone || !preview.redeemRequested || !(preview.redeemablePoints > 0)))
    throw new Error("Refresh the bill and verify rewards again.");
  const amount = verified ? preview.discountedTotal : preview.total;
  if (amount == null || !Number.isFinite(Number(amount)) || Number(amount) < 0)
    throw new Error("Reopen this bill to refresh its total.");
  return {
    online: false,
    expectedTotal: amount,
    payment: {
      amount, method,
      externalReference: method === "CASH" ? null : reference.trim(),
      idempotencyKey: "checkout-" + sessionId,
    },
    verifiedPhone: verified ? preview.phone : null,
  };
}
