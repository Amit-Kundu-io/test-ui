import React from "react";
import { money, cache } from "../api";
import { upiLink } from "../guest/core/upi";
export function Prices({ value: v, full = false }) {
  if (!v) return null;
  const row = (label, n) => (
    <div className="row">
      <span className="grow">{label}</span>
      <b>{money(n, v.currency)}</b>
    </div>
  );
  return (
    <>
      {full && row("Food subtotal", v.subtotal)}
      {v.saleDiscount > 0 &&
        row("Sale (" + v.saleBasisPoints / 100 + "%)", -v.saleDiscount)}
      {v.extraCharge > 0 &&
        row(v.chargeLabel || "Additional charge", v.extraCharge)}
      {full &&
        row(
          "GST / tax (" + (v.taxBasisPoints || 0) / 100 + "%)",
          v.tax ?? v.estimatedTax ?? 0,
        )}
    </>
  );
}
export function PayOnline({ bill }) {
  const link = upiLink(bill);
  const pending = React.useRef(null);
  React.useEffect(() => {
    if (!link) return;
    function check() {
      if (document.visibilityState !== "visible" || pending.current !== bill.id)
        return;
      pending.current = null;
      void cache.refetchQueries(
        {
          type: "active",
          predicate: (q) =>
            q.queryKey[0] === "feed" &&
            q.state.data?.bill?.id === bill.id &&
            !q.state.data.bill.paid,
        },
        { cancelRefetch: false },
      );
    }
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, [link, bill?.id]);
  if (!link) return null;
  return (
    <section className="upi-action">
      <button
        type="button"
        onClick={() => {
          pending.current = bill.id;
          window.location.href = link;
        }}
      >
        Pay online · {money(bill.balanceDue, bill.currency)}
      </button>
      <p>
        Pay {bill.restaurantName} at <strong>{bill.upiId}</strong> in your UPI
        app. Staff will verify receipt. If already paid, do not pay again.
      </p>
    </section>
  );
}
