// Shared filtering and category grouping; no theme needs its own cart or API.
export function menuItems(items, search, category, diet) {
  const q = search.trim().toLowerCase();
  return items.filter(
    (d) =>
      d.available &&
      (!category || d.categoryId === category) &&
      (!diet || d.diet === diet) &&
      (d.name + " " + (d.description || "")).toLowerCase().includes(q),
  );
}
export function menuGroups(categories, items) {
  const groups = new Map(
    categories.map((c) => [c.id, { id: c.id, name: c.name, items: [] }]),
  );
  const other = { id: "__other__", name: "Other dishes", items: [] };
  for (const item of items)
    (groups.get(item.categoryId) || other).items.push(item);
  return [...groups.values(), other].filter((g) => g.items.length);
}
