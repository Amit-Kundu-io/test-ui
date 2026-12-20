import { presetFor } from "./catalog.js";
const hex = /^#[0-9a-f]{6}$/i;
const rgb = (color) =>
  color
    .slice(1)
    .match(/../g)
    .map((v) => parseInt(v, 16));
const encode = (values) =>
  "#" + values.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
export function luminance(color) {
  return rgb(color)
    .map((v) => v / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
}
export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}
function accessibleAccent(brand, bg, paper) {
  // Pick a common readable foreground for both theme surfaces.
  const target = luminance(bg) > 0.45 ? "#000000" : "#ffffff";
  let current = brand;
  for (
    let i = 0;
    i < 64 && Math.min(contrast(current, bg), contrast(current, paper)) < 4.5;
    i++
  ) {
    current = encode(
      rgb(current).map((v, j) => v + (rgb(target)[j] - v) * 0.12),
    );
  }
  return Math.min(contrast(current, bg), contrast(current, paper)) >= 4.5
    ? current
    : target;
}
export function guestTheme(menu = {}) {
  const preset = presetFor(menu.themeStyle);
  const brand =
    typeof menu.themeColor === "string" && hex.test(menu.themeColor)
      ? menu.themeColor
      : preset.accent;
  const {
    background: bg,
    surface: paper,
    text: ink,
    muted,
    border,
  } = preset.palette;
  const accent = accessibleAccent(brand, bg, paper);
  const onAccent =
    contrast(accent, "#ffffff") >= contrast(accent, "#000000")
      ? "#ffffff"
      : "#000000";
  return {
    ...preset,
    layout: preset.id.toLowerCase(),
    style: {
      "--green": accent,
      "--brand": accent,
      "--restaurant-brand": brand,
      "--t-bg": bg,
      "--paper": paper,
      "--t-ink": ink,
      "--t-muted": muted,
      "--border": border,
      "--t-on-accent": onAccent,
      "--t-radius": preset.radius + "px",
    },
  };
}
