export function expiry(value, now = Date.now()) {
  const end = value ? Date.parse(value) : NaN;
  if (!Number.isFinite(end)) return { text: "Expiry unavailable", urgent: false };
  const days = Math.ceil((end - now) / 86400000);
  const date = new Date(end).toLocaleDateString("en-IN", { day:"numeric", month:"short", year:"numeric" });
  return { text: days <= 0 ? "Expired " + date : "Expires " + date + " · " + days + (days === 1 ? " day left" : " days left"), urgent: days <= 7 };
}
