/** All designs use these same quantity/price rules; the server remains authoritative. */
export function cartLines(menu, cart) {
  return menu.items.filter(
    (item) =>
      item.available &&
      Number.isInteger(cart[item.id]) &&
      cart[item.id] > 0 &&
      cart[item.id] <= 20,
  );
}
export function cartSubtotal(lines, cart) {
  return (
    lines.reduce(
      (sum, item) => sum + Math.round(item.price * 100) * cart[item.id],
      0,
    ) / 100
  );
}
export function orderDraft(lines, cart, note) {
  return {
    note: note.slice(0, 500),
    items: lines.map((item) => ({
      menuItemId: item.id,
      quantity: cart[item.id],
    })),
  };
}
