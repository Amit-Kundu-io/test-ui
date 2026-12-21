import { mediaUrl } from "../../../api";
import { luminance } from "../../themes/theme.js";

// Menu prices read better without ".00" (₹240); bills keep exact amounts via api.money.
export function price(amount, currency = "INR") {
  const value = Number(amount) || 0;
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return "₹" + value;
  }
}
export const DIET = {
  VEG: "Vegetarian",
  NON_VEG: "Non-vegetarian",
  EGG: "Contains egg",
};
// Prefer a dish the restaurant flagged; otherwise the most premium dish that has a photo.
export function chefPick(items = []) {
  const ok = items.filter((i) => i.available && mediaUrl(i.imageUrl));
  return (
    ok.find((i) => i.featured || i.chefsPick || i.recommended) ||
    [...ok].sort((a, b) => b.price - a.price)[0] ||
    null
  );
}
// One image per category rail entry, taken from the first dish that has a photo.
export function railCategories(menu) {
  const live = menu.items.filter((i) => i.available);
  const photo = (list) => list.find((i) => mediaUrl(i.imageUrl)) || null;
  const rail = [{ id: "", name: "All", image: photo(live) }];
  for (const c of menu.categories) {
    const own = live.filter((i) => i.categoryId === c.id);
    if (own.length) rail.push({ id: c.id, name: c.name, image: photo(own) });
  }
  return rail;
}
// themeColor may re-tint the dark brand surfaces, but only when text stays readable on it.
export function brandStyle(color) {
  return typeof color === "string" &&
    /^#[0-9a-f]{6}$/i.test(color) &&
    luminance(color) < 0.16
    ? { "--k-plum": color }
    : undefined;
}
