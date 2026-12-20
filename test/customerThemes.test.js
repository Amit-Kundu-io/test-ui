import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { THEMES, presetFor } from "../src/guest/themes/catalog.js";
import { guestTheme, contrast } from "../src/guest/themes/theme.js";
import { menuItems, menuGroups } from "../src/guest/themes/menuData.js";

test("10 unique stable preset IDs, icon packs and visual combinations", () => {
  assert.equal(THEMES.length, 10);
  assert.equal(new Set(THEMES.map((t) => t.id)).size, 10);
  assert.equal(new Set(THEMES.map((t) => t.iconPack)).size, 10);
  assert.equal(
    new Set(
      THEMES.map((t) => [t.menuLayout, t.navigation, t.hero, t.type].join("/")),
    ).size,
    10,
  );
  assert.ok(THEMES.every((t) => /^[A-Z_]{1,16}$/.test(t.id)));
});
test("theme ID and colour cannot inject arbitrary CSS, HTML, or remote icon URLs", () => {
  for (const value of [
    "__proto__",
    "constructor",
    "toString",
    "<script>",
    "UNKNOWN",
    null,
  ]) {
    assert.equal(presetFor(value).id, "MODERN");
    const t = guestTheme({
      themeStyle: value,
      themeColor: "url(https://bad.invalid)",
    });
    assert.equal(t.style["--restaurant-brand"], "#155b49");
    assert.equal(t.id, "MODERN");
  }
});
test("all presets keep readable accents with black, white and saturated tenant colours", () => {
  for (const preset of THEMES) {
    for (const color of [
      preset.accent,
      "#ffffff",
      "#000000",
      "#ff0000",
      "#00ff00",
      "#ffff00",
      "#797979",
    ]) {
      const s = guestTheme({ themeStyle: preset.id, themeColor: color }).style;
      for (const bg of [s["--paper"], s["--t-bg"]]) {
        assert.ok(contrast(s["--green"], bg) >= 4.5, preset.id + " accent");
        assert.ok(contrast(s["--t-ink"], bg) >= 4.5, preset.id + " text");
        assert.ok(contrast(s["--t-muted"], bg) >= 4.5, preset.id + " muted");
      }
      assert.ok(
        contrast(s["--green"], s["--t-on-accent"]) >= 4.5,
        preset.id + " button",
      );
    }
  }
});
test("tenant overrides never mutate shared preset defaults", () => {
  const a = guestTheme({ themeStyle: "MIDNIGHT", themeColor: "#123456" });
  const b = guestTheme({ themeStyle: "MIDNIGHT", themeColor: "#fedcba" });
  assert.notEqual(a.style["--restaurant-brand"], b.style["--restaurant-brand"]);
  assert.equal(
    guestTheme({ themeStyle: "MIDNIGHT" }).style["--restaurant-brand"],
    presetFor("MIDNIGHT").accent,
  );
});
test("menu search, category and diet filters preserve available-only ordering", () => {
  const items = [
    {
      id: 1,
      name: "Paneer",
      categoryId: "a",
      diet: "VEG",
      description: "Grilled",
      available: true,
    },
    { id: 2, name: "Fish", categoryId: "a", diet: "NON_VEG", available: true },
    {
      id: 3,
      name: "Paneer roll",
      categoryId: "b",
      diet: "VEG",
      available: false,
    },
    { id: 4, name: "Tea", categoryId: "unknown", diet: "VEG", available: true },
  ];
  assert.deepEqual(
    menuItems(items, "", "a", "VEG").map((x) => x.id),
    [1],
  );
  assert.deepEqual(
    menuItems(items, "grill", "", "").map((x) => x.id),
    [1],
  );
  assert.deepEqual(
    menuItems(items, "paneer", "", "").map((x) => x.id),
    [1],
  );
  assert.deepEqual(
    menuGroups(
      [
        { id: "a", name: "Mains" },
        { id: "b", name: "Sides" },
      ],
      menuItems(items, "", "", ""),
    ).map((g) => [g.name, g.items.map((x) => x.id)]),
    [
      ["Mains", [1, 2]],
      ["Other dishes", [4]],
    ],
  );
});
test("backend and frontend theme IDs agree when both source projects are available", () => {
  const path = new URL(
    "../../restova-backend/src/main/java/com/restova/restova_backend/settings/theme/CustomerTheme.java",
    import.meta.url,
  );
  if (!existsSync(path)) return; // Standalone web deployments do not contain backend source.
  const src = readFileSync(path, "utf8");
  const ids = src
    .match(/enum CustomerTheme\s*\{\s*([^;]+);/)[1]
    .split(",")
    .map((s) => s.trim());
  assert.deepEqual(
    ids,
    THEMES.map((t) => t.id),
  );
});
