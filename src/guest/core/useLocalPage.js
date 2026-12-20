import { useState } from "react";
// Menu, cart and visit snapshots stay complete: changing visible pages never drops cart prices,
// current visit requests or bill totals. Only rendered rows are windowed.
export function pageItems(items, requestedPage, size) {
  const page = Math.max(
    0,
    Math.min(requestedPage, Math.ceil(items.length / size) - 1),
  );
  return {
    page,
    items: items.slice(page * size, (page + 1) * size),
    more: (page + 1) * size < items.length,
    total: items.length,
    offset: page * size,
  };
}
export function useLocalPage(items, size = 25) {
  const [requestedPage, setPage] = useState(0);
  return { ...pageItems(items, requestedPage, size), setPage };
}
