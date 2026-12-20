// Typed committed WebSocket patches. Do not guess missing rows at offset page boundaries.
// Return {data, reload} so ONLY an affected page that cannot be reconstructed is refreshed.
const active = new Set(["PENDING", "PLACED", "PREPARING", "READY"]);
const kitchenStates = new Set(["PLACED", "PREPARING", "READY"]);
const cmpId = (a, b) => String(a.id).localeCompare(String(b.id));
const time = (x) => Date.parse(x.createdAt || x.expiresAt || 0) || 0;
const chrono = (a, b) => time(a) - time(b) || cmpId(a, b);
const recent = (a, b) => time(b) - time(a) || cmpId(a, b);
const priority = (a, b) =>
  Number(b.type === "REQUEST_BILL") - Number(a.type === "REQUEST_BILL") ||
  chrono(a, b);
const sameIds = (a, b) =>
  a.length === b.length && a.every((x, i) => x.id === b[i].id);
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Complete page zero can be reconstructed; on a partial page, updates that stay in
// place are safe. Insertions, removals and moved rows require a fresh page boundary.
function changeList(
  rows,
  remove,
  incoming,
  compare,
  { page = 0, more = false, size = 25 } = {},
) {
  const before = rows || [];
  const add = new Map(incoming.map((x) => [x.id, x]));
  const merged = before
    .filter((x) => !remove(x) && !add.has(x.id))
    .concat(incoming)
    .sort(compare);
  if (page) {
    if (!before.some((x) => remove(x) || add.has(x.id)))
      return { items: before, reload: true };
    if (!sameIds(before, merged)) return { items: before, reload: true };
    return { items: merged, reload: false };
  }
  if (more && before.length >= size) {
    // New first-page rows with stable sort can be inserted without fetching the tail.
    // A removed visible row may need an unknown replacement from the next page.
    const removed = before.some((x) => !merged.some((y) => x.id === y.id));
    if (removed || merged.length < size) return { items: before, reload: true };
    return { items: merged.slice(0, size), reload: false };
  }
  if (merged.length > size)
    return { items: merged.slice(0, size), reload: true };
  return { items: merged, reload: false };
}

function matchesOrder(o, section, filter) {
  return (
    !!o &&
    (filter ? o.status === filter : section === "all" || active.has(o.status))
  );
}
const requestForSession = (r, sessions) => sessions.has(r.sessionId);
function patchActivity(data, e, section, filter, page, size) {
  const f = e.floor;
  const t = f.tables[0];
  const involved = new Set([e.sessionId, t?.sessionId].filter(Boolean));
  const context = { page, size };
  let reload = false;
  const next = { ...data };
  if (section === "all" || section === "desk") next.stats = e.stats;
  const update = (field, remove, incoming, compare, more) => {
    const x = changeList(data[field] || [], remove, incoming, compare, {
      ...context,
      more,
    });
    next[field] = x.items;
    reload ||= x.reload;
  };
  if (section !== "requests") {
    if (e.order || e.sessionClosed)
      update(
        "orders",
        (o) =>
          (e.sessionClosed && o.sessionId === e.sessionId) ||
          o.id === e.order?.id,
        !e.sessionClosed && matchesOrder(e.order, section, filter)
          ? [e.order]
          : [],
        recent,
        data.moreOrders,
      );
    if (
      ["PROPOSAL", "TABLE", "SESSION", "BILL"].includes(e.cause) &&
      (!filter || filter === "PENDING")
    )
      update(
        "firstOrders",
        (o) => o.tableId === e.tableId,
        f.firstOrders || [],
        section === "all" ? recent : chrono,
        data.moreOrders,
      );
  }
  if (section !== "orders") {
    if (
      ["REQUEST", "SESSION", "BILL", "PROPOSAL"].includes(e.cause) &&
      involved.size
    )
      update(
        "requests",
        (o) => requestForSession(o, involved),
        f.requests || [],
        section === "all" ? recent : priority,
        data.moreRequests,
      );
    if (["CALL", "TABLE", "SESSION", "PROPOSAL"].includes(e.cause))
      update(
        "tableCalls",
        (o) => o.tableId === e.tableId,
        f.tableCalls || [],
        section === "all" ? recent : chrono,
        data.moreRequests,
      );
  }
  return { data: next, reload };
}

function floorFeatures(t, f) {
  const pending = (f.firstOrders || []).some((o) => o.tableId === t.id);
  const requested = (f.requests || []).some(
    (r) =>
      r.sessionId === t.sessionId &&
      r.type === "REQUEST_BILL" &&
      (!r.status || r.status === "OPEN"),
  );
  const payment =
    !!t.sessionId &&
    requested &&
    (f.sessionActivity?.[t.sessionId]?.rounds || 0) > 0;
  return { pending, requested, payment };
}
function floorMatch(t, f, filter) {
  if (!t) return false;
  const { payment, pending } = floorFeatures(t, f);
  switch (filter) {
    case "Payment":
      return payment;
    case "Awaiting approval":
      return pending;
    case "Occupied":
      return t.enabled && t.occupied;
    case "Reserved":
      return t.enabled && !t.occupied && t.reserved;
    case "Available":
      return t.enabled && !t.occupied && !t.reserved;
    case "Disabled":
      return !t.enabled;
    default:
      return true;
  }
}
function floorRank(t, f) {
  const { requested, pending } = floorFeatures(t, f);
  return [requested ? 0 : 1, pending ? 0 : 1, t.occupied ? 0 : 1, t.name, t.id];
}
function nameMatches(t, search) {
  return (
    !search ||
    (t?.name || "").toLowerCase().includes(search.trim().toLowerCase())
  );
}
function patchFloor(data, e, filter, page, size, search) {
  const f = e.floor,
    t = f.tables[0],
    before = data.tables || [];
  const old = before.find((x) => x.id === e.tableId);
  const matches = floorMatch(t, f, filter) && nameMatches(t, search);
  // All/filtered partial pages can change when an unseen row enters or a visible
  // row changes priority. Preserve the server's exact sort; don't invent a boundary.
  if (page || data.hasNext) {
    if (!old)
      return page || matches ? { data, reload: true } : { data, reload: false };
    if (!matches) return { data, reload: true };
    const previousRank = floorRank(old, data),
      nextRank = floorRank(t, f);
    if (!eq(previousRank, nextRank)) {
      const change =
        nextRank[0] - previousRank[0] ||
        nextRank[1] - previousRank[1] ||
        nextRank[2] - previousRank[2];
      if (page || change >= 0 || old.name !== t.name)
        return { data, reload: true };
    }
  }
  if (!old && !matches) return { data, reload: false };
  const related = new Set(
    [old?.sessionId, e.sessionId, t?.sessionId].filter(Boolean),
  );
  const next = {
    ...data,
    tables: before
      .map((x) => (x.id === e.tableId ? t : x))
      .filter((x) => x && (x.id !== e.tableId || matches)),
    firstOrders: (data.firstOrders || []).filter(
      (x) => x.tableId !== e.tableId,
    ),
    requests: (data.requests || []).filter((x) => !related.has(x.sessionId)),
    tableCalls: (data.tableCalls || []).filter((x) => x.tableId !== e.tableId),
    sessionActivity: { ...data.sessionActivity },
  };
  for (const id of related) delete next.sessionActivity[id];
  if (matches) {
    if (!old) next.tables.push(t);
    next.firstOrders.push(...(f.firstOrders || []));
    next.requests.push(...(f.requests || []));
    next.tableCalls.push(...(f.tableCalls || []));
    Object.assign(next.sessionActivity, f.sessionActivity);
  }
  if (next.tables.length > size) return { data, reload: true };
  // The table component sorts displayed cards; complete lists have no inaccessible boundary.
  return { data: next, reload: false };
}

function patchKitchen(data, e, page, size, filter) {
  if (!e.order && !e.sessionClosed) return { data, reload: false };
  const eligible =
    !e.sessionClosed &&
    e.order &&
    kitchenStates.has(e.order.status) &&
    (!filter || e.order.status === filter);
  const x = changeList(
    data.items || [],
    (o) =>
      (e.sessionClosed && o.sessionId === e.sessionId) || o.id === e.order?.id,
    eligible ? [e.order] : [],
    chrono,
    { page, size, more: data.hasNext },
  );
  return { data: { ...data, items: x.items }, reload: x.reload };
}

export function parseLive(body) {
  if (body === "sync") return { kind: "sync" };
  try {
    const e = JSON.parse(body);
    if (e?.kind === "floor" && Array.isArray(e.floor?.tables) && e.stats)
      return e;
    if (e?.kind === "kitchen") return e;
    if (e?.kind === "visit" && Array.isArray(e.data?.orders)) return e;
    if (e?.kind === "pending" && typeof e.data?.requestId === "string")
      return e;
  } catch {}
  return { kind: "sync" };
}

export function patchFeed(key, data, event) {
  const [, scope, lane, path, pageArg, paramsArg] = key;
  if (event.kind === "visit" && scope.startsWith("guest:"))
    return { data: event.data, reload: false };
  if (event.kind === "pending" && scope.startsWith("pending:"))
    return { data: event.data, reload: false };
  if (!data || event.kind === "sync") return { data, reload: true };
  if (!scope.startsWith("staff:")) return { data, reload: true };
  if (event.kind === "kitchen") {
    if (typeof lane === "number")
      return patchKitchen(data, event, lane, 25, "");
    if (lane === "view" && path === "/staff/kitchen/page")
      return patchKitchen(
        data,
        event,
        pageArg,
        Number(paramsArg?.size || 25),
        paramsArg?.filter || "",
      );
    return { data, reload: false };
  }
  if (event.kind !== "floor") return { data, reload: true };
  if (typeof lane === "number")
    return patchActivity(data, event, data.desk ? "desk" : "all", "", lane, 25);
  if (lane === "view") {
    const size = Number(paramsArg?.size || 25);
    if (path === "/staff/activity/page")
      return patchActivity(
        data,
        event,
        paramsArg?.section || "orders",
        paramsArg?.filter || "",
        pageArg,
        size,
      );
    if (path === "/staff/floor/page" || path === "/staff/bills/requests/page")
      return patchFloor(
        data,
        event,
        path.includes("/bills/") ? "Payment" : paramsArg?.filter || "All",
        pageArg,
        size,
        paramsArg?.search,
      );
  }
  if (lane === "table-orders") {
    if (event.sessionId !== path || !event.order)
      return { data, reload: false };
    const x = changeList(
      data.items || [],
      (o) => o.id === event.order.id,
      [event.order],
      chrono,
      { page: pageArg, more: data.hasNext, size: data.size || 25 },
    );
    return { data: { ...data, items: x.items }, reload: x.reload };
  }
  if (lane === "table-editor") {
    const incoming = event.floor.tables.filter((t) =>
      nameMatches(t, pageArg?.search),
    );
    const x = changeList(
      data.items || [],
      (o) => o.id === event.tableId,
      incoming,
      (a, b) => a.name.localeCompare(b.name) || cmpId(a, b),
      { page: Number(path), more: data.hasNext, size: data.size || 25 },
    );
    return { data: { ...data, items: x.items }, reload: x.reload };
  }
  // The admin-only socket supplies bill summaries; legacy hint-only events use a narrow reload.
  if (lane === "bill-history" || lane === "outstanding") {
    if (event.cause !== "BILL") return { data, reload: false };
    if (!event.bill?.id || !event.bill.issuedAt) return { data, reload: true };
    const x = changeList(
      data.items || [],
      (b) => b.id === event.bill.id,
      lane === "outstanding" && event.bill.paid ? [] : [event.bill],
      (a, b) => Date.parse(b.issuedAt) - Date.parse(a.issuedAt) || cmpId(a, b),
      { page: Number(path), more: data.hasNext, size: data.size || 25 },
    );
    return { data: { ...data, items: x.items }, reload: x.reload };
  }
  return { data, reload: false };
}

/** Update existing query data without invalidating its siblings. Inactive pages are stale
 * on navigation if the event could change their boundaries. In-flight reads are reconciled. */
export function applyLive(cache, prefix, event, requestSync) {
  for (const q of cache.getQueryCache().findAll({ queryKey: prefix })) {
    if (event.kind === "visit" || event.kind === "pending") {
      const result = patchFeed(q.queryKey, q.state.data, event);
      if (!result.reload) {
        void cache.cancelQueries({ queryKey: q.queryKey, exact: true });
        cache.setQueryData(q.queryKey, result.data);
        continue;
      }
    }
    if (q.state.isInvalidated) {
      if (q.isActive()) requestSync(q.queryKey);
      continue;
    }
    const result = patchFeed(q.queryKey, q.state.data, event);
    if (
      result.reload ||
      (q.state.fetchStatus === "fetching" && !eq(result.data, q.state.data))
    ) {
      if (q.isActive()) requestSync(q.queryKey);
      else
        void cache.invalidateQueries({
          queryKey: q.queryKey,
          exact: true,
          refetchType: "none",
        });
    } else if (result.data !== q.state.data) {
      cache.setQueryData(q.queryKey, result.data);
    }
  }
}
