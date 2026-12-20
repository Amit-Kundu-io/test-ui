import React, { useState, useRef } from "react";
import { id } from "../api";
import { Pager, QueryState, usePagedQuery } from "../components/Paging";

export default function ManualOrder({
  table,
  feedKey,
  call,
  refresh,
  busy,
  run,
  close,
}) {
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [dish, setDish] = useState(null);
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const attempt = useRef(null);
  const q = usePagedQuery(
    ["manual-menu", feedKey],
    call,
    "/staff/menu/items/page",
    page,
    { search },
    { staleTime: 30000, refetchOnWindowFocus: false },
  );
  const items = q.data?.items || [];
  function submit() {
    run(async () => {
      const line = {
        menuItemId: dish.id,
        quantity: qty,
        note: note.trim() || null,
      };
      const signature = JSON.stringify(line);
      if (attempt.current?.signature !== signature)
        attempt.current = { signature, key: id() };
      await call("/staff/sessions/" + table.sessionId + "/orders", "POST", {
        idempotencyKey: attempt.current.key,
        items: [line],
      });
      close();
      await refresh();
    });
  }
  return (
    <fieldset
      disabled={busy}
      style={{
        minWidth: 0,
        border: "1px solid #ccd9d4",
        borderRadius: 14,
        padding: 12,
      }}
    >
      <legend>Add order · {table.name}</legend>
      {!dish ? (
        <>
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              setPage(0);
              setSearch(e.currentTarget.elements.dishName.value.trim());
            }}
          >
            <input
              className="grow"
              name="dishName"
              type="search"
              aria-label="Dish name"
              placeholder="Find a dish"
              maxLength={60}
              style={{ minWidth: 0, width: "50%" }}
            />
            <button type="submit">Search</button>
          </form>
          <QueryState query={q} label="Loading menu…" rows={2}>
            <div
              style={{
                maxHeight: 260,
                overflowY: "auto",
                display: "grid",
                gap: 6,
                marginBlock: 10,
              }}
            >
              {!items.length && <p>No matching dishes.</p>}
              {items.map((i) => (
                <button
                  key={i.id}
                  type="button"
                  className="light"
                  disabled={!i.available}
                  onClick={() => setDish(i)}
                >
                  {i.name} ·{" "}
                  {i.available ? Number(i.price).toFixed(2) : "Unavailable"}
                </button>
              ))}
            </div>
            <Pager
              page={page}
              setPage={setPage}
              more={q.data?.hasNext}
              count={items.length}
              busy={q.isFetching}
            />
          </QueryState>
        </>
      ) : (
        <>
          <h4>{dish.name}</h4>
          <div className="row">
            <button
              type="button"
              aria-label="Decrease quantity"
              disabled={qty <= 1}
              onClick={() => setQty(qty - 1)}
            >
              −
            </button>
            <strong>{qty}</strong>
            <button
              type="button"
              aria-label="Increase quantity"
              disabled={qty >= 20}
              onClick={() => setQty(qty + 1)}
            >
              +
            </button>
            <span>Subtotal {(qty * Number(dish.price)).toFixed(2)}</span>
          </div>
          <label>
            Kitchen note
            <input
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional"
            />
          </label>
          <div className="row">
            <button type="button" onClick={submit}>
              Add to {table.name}
            </button>
            <button
              type="button"
              className="light"
              onClick={() => {
                setDish(null);
                setQty(1);
                setNote("");
              }}
            >
              Back
            </button>
          </div>
        </>
      )}
      <button type="button" className="light" onClick={close}>
        Cancel
      </button>
    </fieldset>
  );
}
