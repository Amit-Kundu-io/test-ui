// Shared, pure helpers for transport configuration and safe user-facing errors.
export function backendOrigin(value, pageProtocol = "") {
  let url;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error(
      "Invalid API URL. Set VITE_API_BASE_URL to the backend origin.",
    );
  }
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    (pageProtocol === "https:" && url.protocol !== "https:")
  )
    throw new Error(
      "API URL must be an HTTP(S) origin without a path, and HTTPS when the website uses HTTPS.",
    );
  return url.origin;
}
const fallback = {
  400: "Check the information you entered.",
  401: "Authentication required. Check your credentials.",
  403: "You do not have permission to perform this action.",
  404: "This resource is no longer available.",
  409: "The information has changed. Refresh and try again.",
  429: "Too many requests. Please wait and try again.",
  500: "Something went wrong on the server.",
  503: "The service is busy or temporarily unavailable. Please try again.",
};
export function apiError(status, data) {
  const message =
    typeof data?.error === "string"
      ? data.error
      : typeof data?.message === "string"
        ? data.message
        : fallback[status] || `Request failed (${status}).`;
  const fields =
    data?.fields && typeof data.fields === "object" ? data.fields : {};
  const details = Object.entries(fields).map(
    ([key, value]) =>
      `${key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())}: ${String(value)}`,
  );
  return Object.assign(new Error([message, ...details].join(" · ")), {
    status,
    code: data?.code,
    fields,
  });
}
export const feedInterval = (live, status) =>
  live || [401, 403, 404].includes(status) ? false : 30000;

// Infinity still honors explicit invalidation, unlike the static staleTime setting.
export const feedStaleTime = (live) => (live ? Infinity : 30000);
