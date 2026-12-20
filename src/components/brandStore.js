// Public menu branding only. Never reuse a different QR's branding.
const key = (qr) => "restova.brand.v1:" + qr;
const lifetime = 7 * 86400000;
export function saveBrand(qr, menu) {
  if (!qr || !menu) return;
  try {
    const storage = globalThis.localStorage;
    if (!menu.logoUrl) {
      storage.removeItem(key(qr));
      return;
    }
    storage.setItem(
      key(qr),
      JSON.stringify({
        logoUrl: menu.logoUrl,
        restaurantName: menu.restaurantName,
        until: Date.now() + lifetime,
      }),
    );
  } catch {
    /* Browsing without storage uses the default icon. */
  }
}
export function readBrand(qr) {
  if (!qr) return null;
  try {
    const storage = globalThis.localStorage;
    const brand = JSON.parse(storage.getItem(key(qr)));
    if (
      brand?.until > Date.now() &&
      typeof brand.logoUrl === "string" &&
      typeof brand.restaurantName === "string"
    )
      return brand;
    storage.removeItem(key(qr));
  } catch {}
  return null;
}
