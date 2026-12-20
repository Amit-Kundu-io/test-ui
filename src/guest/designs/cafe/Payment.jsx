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
      <section className="cafe-panel cd-stack">
        <Icon name="pending" size={42} />
        <h2>
          <PendingTitle p={p} />
        </h2>
        <PendingDetails p={p} />
        {p.ended && <button onClick={p.end}>Start again</button>}
      </section>
    );
  if (p.stage === "receipt")
    return (
      <section className="cafe-panel cd-receipt cd-stack">
        <div className="cafe-receipt-title">
          <Icon name="payment" size={35} />
          <h2>Your bill</h2>
        </div>
        <ReceiptDetails p={p} />
        <div className="cd-actions">
          <button onClick={p.print}>
            <Icon name="print" /> Print receipt
          </button>
          {p.bill.paid && (
            <button className="cd-secondary" onClick={p.end}>
              <Icon name="done" /> End visit
            </button>
          )}
        </div>
      </section>
    );
  if (p.stage !== "checkout") return <VisitIssue p={p} Icon={Icon} />;
  return (
    <section className="cd-stack">
      <div className="cafe-bill-summary">
        <div>
          <small>Orders & payment</small>
          <h2>Your visit</h2>
        </div>
        {p.summary && (
          <div>
            <small>Estimated total incl. tax</small>
            <strong>
              {money(p.summary.estimatedTotal, p.summary.currency)}
            </strong>
          </div>
        )}
      </div>
      {p.orders.map((o, i) => (
        <article className="cafe-panel cd-stack" key={o.id}>
          <div className="cafe-list-title">
            <h3>Order {p.orderPage.offset + i + 1}</h3>
            {p.menu.showFoodStatus && o.status && (
              <span className="cd-status-chip">{human(o.status)}</span>
            )}
          </div>
          <OrderLines order={o} currency={p.menu.currency} />
        </article>
      ))}
      <OrderPager p={p} />
      <form className="cafe-panel cd-stack" onSubmit={p.checkout.submit}>
        <h2>Ready to go?</h2>
        <p>We'll bring your bill to your table.</p>
        <CheckoutFields p={p} Icon={Icon} />
        <button className="cafe-submit" disabled={p.checkout.disabled}>
          <Icon name="payment" />
          {p.checkout.requested ? "Update payment request" : "Request payment"}
        </button>
        <PaymentNotice p={p} />
      </form>
    </section>
  );
}
