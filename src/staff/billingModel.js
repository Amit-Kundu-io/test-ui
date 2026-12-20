// Only an occupied session with a real bill request and a non-cancelled order belongs in the queue.
export function paymentForTable(table, requests, orders, summary) {
  if (!table.occupied || !table.sessionId)
    return { requested: false, ready: false };
  const rounds = orders.filter(
    (o) => o.sessionId === table.sessionId && o.status !== "CANCELLED",
  );
  const count = summary?.rounds ?? rounds.length;
  const unfinished =
    summary?.unfinished ?? rounds.filter((o) => o.status !== "SERVED").length;
  const requested =
    requests.some(
      (r) =>
        r.sessionId === table.sessionId &&
        r.type === "REQUEST_BILL" &&
        (!r.status || r.status === "OPEN"),
    ) && count > 0;
  return {
    requested,
    ready: requested && unfinished === 0,
  };
}

// The server-issued invoice is authoritative; rendering it needs no extra GET.
export function receiptFromBill(b) {
  const clean = (v) => String(v ?? "").replace(/[\x00-\x1f\x7f]/g, " ");
  const amount = (v) => Number(v ?? 0).toFixed(2);
  const lines = [
    "",
    ...(b.items || []).map(
      (l) =>
        `${l.quantity} x ${clean(l.name)} @ ${amount(l.unitPrice)} = ${amount(l.amount)}`,
    ),
  ];
  return [
    clean(b.restaurantName),
    "RECEIPT " + b.billNumber,
    "Table: " + clean(b.tableName),
    "Issued (UTC): " + b.issuedAt,
    "--------------------------------",
    ...lines,
    "--------------------------------",
    "Subtotal: " + b.currency + " " + amount(b.subtotal),
    "Sale discount (" +
      (b.saleBasisPoints || 0) / 100 +
      "%): " +
      amount(b.saleDiscount),
    clean(b.chargeLabel || "Additional charge") + ": " + amount(b.extraCharge),
    "GST / tax (" + (b.taxBasisPoints || 0) / 100 + "%): " + amount(b.tax),
    "Loyalty discount: " + amount(b.loyaltyDiscount),
    "Points earned: " + (b.loyaltyEarned || 0),
    "TOTAL: " + b.currency + " " + amount(b.total),
    "Paid: " + b.currency + " " + amount(b.paidAmount),
    "Due: " + b.currency + " " + amount(b.balanceDue),
    "Status: " + b.paymentStatus,
    "",
  ].join("\n");
}
