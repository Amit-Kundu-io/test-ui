import React from "react";
import { human, money } from "../../../api";
import { usePaymentScreen } from "../../core/usePaymentScreen";
import {
  CheckoutFields,
  OrderLines,
  PendingTitle,
  PendingDetails,
  ReceiptDetails,
  VisitIssue,
  PaymentNotice,
  OrderPager,
} from "../shared/Parts";
import Icon from "./Icons";
export default function Payment({ vm }) {
  const p = usePaymentScreen(vm);
  if (p.stage === "pending")
    return (
      <div className="royal-folio">
        <div className="royal-folio-head">
          <Icon name="pending" size={36} />
          <h2>
            <PendingTitle p={p} />
          </h2>
        </div>
        <section className="royal-document cd-stack">
          <PendingDetails p={p} />
          {p.ended && <button onClick={p.end}>Start again</button>}
        </section>
      </div>
    );
  if (p.stage === "receipt")
    return (
      <div className="royal-folio cd-receipt">
        <div className="royal-folio-head">
          <Icon name="brand" size={42} />
          <h2>Dining receipt</h2>
        </div>
        <section className="royal-document cd-stack">
          <h3>Your bill</h3>
          <ReceiptDetails p={p} />
          <div className="royal-receipt-actions cd-actions">
            <button className="cd-secondary" onClick={p.print}>
              <Icon name="print" /> Print receipt
            </button>
            {p.bill.paid && (
              <button onClick={p.end}>
                <Icon name="done" /> End visit
              </button>
            )}
          </div>
        </section>
      </div>
    );
  if (p.stage !== "checkout")
    return (
      <div className="royal-folio">
        <VisitIssue p={p} Icon={Icon} />
      </div>
    );
  return (
    <div className="royal-folio">
      <div className="royal-folio-head">
        <Icon name="payment" size={32} />
        <h2>Your dining bill</h2>
      </div>
      <div className="royal-checkout">
        <form
          className="royal-bill-request cd-stack"
          onSubmit={p.checkout.submit}
        >
          <h3>Table-side payment</h3>
          {p.summary && (
            <div className="royal-estimate">
              <small>Estimated total with tax</small>
              <strong>
                {money(p.summary.estimatedTotal, p.summary.currency)}
              </strong>
            </div>
          )}
          <p>Your waiter will present the bill and collect payment.</p>
          <CheckoutFields p={p} Icon={Icon} />
          <button disabled={p.checkout.disabled}>
            <Icon name="payment" />
            {p.checkout.requested
              ? "Update payment request"
              : "Request payment"}
          </button>
          <PaymentNotice p={p} />
        </form>
        <section className="royal-bill-orders cd-stack">
          <h3>Orders for your table</h3>
          {p.orders.map((o, i) => (
            <article key={o.id} className="royal-order cd-stack">
              <div className="royal-cart-head">
                <b>Order {p.orderPage.offset + i + 1}</b>
                {p.menu.showFoodStatus && o.status && (
                  <span className="cd-status-chip">{human(o.status)}</span>
                )}
              </div>
              <OrderLines order={o} currency={p.menu.currency} />
            </article>
          ))}
          <OrderPager p={p} />
        </section>
      </div>
    </div>
  );
}
