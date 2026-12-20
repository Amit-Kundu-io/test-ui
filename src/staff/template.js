export const defaults = {
  width: 80,
  layout: "classic",
  heading: "",
  address: "",
  phone: "",
  taxId: "",
  footer: "Thank you for dining with us!",
};
export const fields = [
  ["heading", "Custom heading", 64],
  ["address", "Address", 160],
  ["phone", "Contact number", 32],
  ["taxId", "GSTIN / tax ID", 32],
  ["footer", "Footer message", 160],
];
export function cleanTemplate(input) {
  const v = {
    ...defaults,
    width: Number(input?.width) === 58 ? 58 : 80,
    layout: input?.layout === "compact" ? "compact" : "classic",
  };
  for (const [k, , len] of fields)
    if (typeof input?.[k] === "string")
      v[k] = input[k]
        .replace(/[\u0000-\u001f]/g, " ")
        .trim()
        .slice(0, len);
  return v;
}
export function templateKey(tenant) {
  return "restova.receipt.v1:" + encodeURIComponent(tenant);
}
export function readTemplate(tenant) {
  try {
    return cleanTemplate(JSON.parse(localStorage.getItem(templateKey(tenant))));
  } catch {
    return defaults;
  }
}
