export function checkoutDetails(enabled, join, form, reuse = false) {
  if (enabled && join && reuse)
    return {
      phoneValid: true,
      joining: true,
      valid: true,
      body: { useOrderContact: true, redeem: Boolean(form.redeem) },
    };
  const phone = form.phone.replace(/[ ()-]/g, "");
  const phoneValid = /^(?:[6-9][0-9]{9}|\+[1-9][0-9]{7,14})$/.test(phone);
  const name = form.name.trim();
  const joining = Boolean(enabled && join);
  const valid =
    !joining || (name.length > 0 && name.length <= 100 && phoneValid);
  return {
    phoneValid,
    joining,
    valid,
    body: joining ? { name, phone, redeem: Boolean(form.redeem) } : {},
  };
}
export function paymentStage(session) {
  if (session.pending) return "pending";
  if (!session.active) return "empty";
  if (session.feed.error) return "error";
  if (!session.feed.data) return "loading";
  return session.feed.data.bill ? "receipt" : "checkout";
}

// Only a fresh successful public menu can confirm that an expired visit is safe to discard.
export function releasedExpiredVisit(status, tableAvailable, fresh) {
  return (
    (status === 401 || status === 404) &&
    tableAvailable === true &&
    fresh === true
  );
}
