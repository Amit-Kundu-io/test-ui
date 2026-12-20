// The API still validates each bearer token. These timestamps only drive scheduling.
export function refreshDelay(pair, now = Date.now()) {
  const lifetime = Number(pair?.accessTokenExpiresInSeconds) * 1000;
  const expires = Date.parse(pair?.expiresAt);
  if (!Number.isFinite(lifetime) || lifetime <= 0) return 0;
  const left = Number.isFinite(expires)
    ? Math.min(lifetime, expires - now)
    : lifetime;
  return Math.max(0, left - Math.min(30000, lifetime / 5));
}
export function reusable(pair, now = Date.now()) {
  return Boolean(
    pair?.accessToken &&
    pair.refreshToken &&
    pair.userId &&
    pair.restaurantId &&
    ["RESTAURANT_ADMIN", "WAITER", "KITCHEN"].includes(pair.role) &&
    Date.parse(pair.expiresAt) > now &&
    Date.parse(pair.refreshTokenExpiresAt) > now &&
    refreshDelay(pair, now) > 0,
  );
}
