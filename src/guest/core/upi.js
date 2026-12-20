export function upiLink(b) {
  const due = Number(b?.balanceDue);
  if (
    !b ||
    b.paid ||
    b.currency !== "INR" ||
    !b.id ||
    !Number.isFinite(due) ||
    due <= 0 ||
    !/^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9.-]{2,35}$/.test(b.upiId || "")
  )
    return null;
  const params = new URLSearchParams({
    pa: b.upiId,
    pn: b.restaurantName,
    tr: b.id.replaceAll("-", ""),
    tn: "Bill " + b.billNumber,
    am: due.toFixed(2),
    cu: "INR",
  });
  return "upi://pay?" + params.toString().replaceAll("+", "%20");
}
