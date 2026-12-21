import React, { memo } from "react";
import { Clock3 } from "lucide-react";

import { nextOrderAction, statusText } from "./orderActions";
export const Ticket = memo(function Ticket({
  order: o,
  act,
  role,
  showFoodStatus = o.showFoodStatus !== false,
}) {
  const first = !!o.quote;
  const status = first ? "PENDING" : o.status;
  const base = "/staff/sessions/" + o.sessionId + "/orders/" + o.id + "/status";
  const step = (s) => act(base, "PATCH", { status: s });
  const simplified = !showFoodStatus && !first;
  const open = !["SERVED", "CANCELLED"].includes(status);
  const admin = role === "RESTAURANT_ADMIN";
  const next = nextOrderAction(status, role, showFoodStatus);
  return (
    <article className={"ticket " + status}>
      <div className="row">
        <h3 className="grow">{o.tableName}</h3>
        <small>{statusText(status, showFoodStatus)}</small>
      </div>
      {first && o.contactHint && <p>Guest · {o.contactHint}</p>}
      <div className="row muted">
        <Clock3 size={15} />
        {first
          ? o.requiresCode
            ? "Verify at table"
            : "Awaiting approval"
          : new Date(o.createdAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
      </div>
      <section className="grow">
        {(o.quote || o).items.map((i, n) => (
          <div className="line" key={n}>
            <b>
              {i.quantity} × {i.name}
            </b>
            {i.note && <p>{i.note}</p>}
          </div>
        ))}
        {o.note && <blockquote>{o.note}</blockquote>}
      </section>
      {first ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            act("/staff/first-orders/" + o.id + "/approve", "POST", {
              confirmationCode:
                e.currentTarget.elements.code?.value.trim() || null,
            });
          }}
        >
          {o.requiresCode && (
            <input
              name="code"
              pattern="[A-Fa-f0-9]{8}"
              required
              aria-label="Table code"
              placeholder="8-character table code"
            />
          )}
          <button>
            {o.requiresCode ? "Verify & approve" : "Approve order"}
          </button>
        </form>
      ) : next ? (
        <button onClick={() => step(next.target)}>{next.label}</button>
      ) : simplified && open && role === "KITCHEN" ? (
        <p>Awaiting floor approval</p>
      ) : null}
      {((status === "PENDING" && role !== "KITCHEN") ||
        (admin && ["PLACED", "PREPARING"].includes(status))) && (
        <button
          className="danger"
          onClick={() =>
            confirm("Cancel this order?") &&
            (first
              ? act("/staff/first-orders/" + o.id + "/reject", "POST")
              : step("CANCELLED"))
          }
        >
          {status === "PENDING" ? "Reject" : "Cancel order"}
        </button>
      )}
    </article>
  );
});
