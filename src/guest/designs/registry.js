// Add a trusted lazy module here; never turn server strings into import paths or URLs.
export const DESIGNS = Object.freeze(
  [
    {
      id: "CUSTOM_KESAR",
      label: "Kesar",
      description:
        "Indian fine-casual app · chef's pick, photo categories and bottom navigation",
      preview: "#4a1237",
      load: () => import("./kesar/index.jsx"),
    },
    {
      id: "CUSTOM_CAFE",
      label: "Coffee house",
      description:
        "Independent café app · floating basket and custom cup icons",
      preview: "#a04b28",
      load: () => import("./cafe/index.jsx"),
    },
    {
      id: "CUSTOM_ROYAL",
      label: "Royal dining",
      description:
        "Independent fine-dining app · menu folio and table-side service",
      preview: "#8b6a30",
      load: () => import("./royal/index.jsx"),
    },
    {
      id: "CUSTOM_STREET",
      label: "Street kitchen",
      description:
        "Independent takeaway app · ticket board and fixed order dock",
      preview: "#c94123",
      load: () => import("./street/index.jsx"),
    },
    {
      id: "CUSTOM_BISTRO",
      label: "Garden bistro",
      description:
        "Independent bistro app · categorized menu and live cart summary",
      preview: "#285841",
      load: () => import("./bistro/index.jsx"),
    },
  ].map(Object.freeze),
);
export const LEGACY = Object.freeze({
  id: "LEGACY",
  load: () => import("./legacy/index.jsx"),
});
const designs = new Map(DESIGNS.map((x) => [x.id, x]));
export const findDesign = (id) => designs.get(id);
export const resolveDesign = (id) => findDesign(id) || LEGACY;
export const validCustomKey = (value) =>
  typeof value === "string" && /^CUSTOM_[A-Z0-9][A-Z0-9_]{0,8}$/.test(value);
