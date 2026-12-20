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
      <section className="street-paper cd-stack">
        <div className="street-pending">
          <Icon name="pending" size={44} />
          <h2>
            <PendingTitle p={p} />
          </h2>
        </div>
        <PendingDetails p={p} />
        {p.ended && <button onClick={p.end}>Start again</button>}
      </section>
    );
  if (p.stage === "receipt")
    return (
      <section className="street-paper cd-receipt cd-stack">
        <div className="street-receipt-title">
          <h2>Your bill</h2>
          <Icon name="payment" size={40} />
        </div>
        <ReceiptDetails p={p} />
        <div className="street-order-action">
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
      <div className="street-checkout-total">
        <div>
          <h2>Time to pay?</h2>
          <p>Estimated total including tax</p>
        </div>
        <strong>
          {p.summary
            ? money(p.summary.estimatedTotal, p.summary.currency)
            : "—"}
        </strong>
      </div>
      <form className="street-pay-form" onSubmit={p.checkout.submit}>
        <div className="street-request">
          <div>
            <h3>Request your bill</h3>
            <p>Staff will collect payment at your table.</p>
          </div>
          <button disabled={p.checkout.disabled}>
            <Icon name="payment" />
            {p.checkout.requested
              ? "Update payment request"
              : "Request payment"}
          </button>
        </div>
        <CheckoutFields p={p} Icon={Icon} />
        <PaymentNotice p={p} />
      </form>
      <h2 className="street-large">Your order tickets</h2>
      <div className="street-board">
        {p.orders.map((o, i) => (
          <article className="street-paper cd-stack" key={o.id}>
            <div className="street-receipt-title">
              <h3>Order {p.orderPage.offset + i + 1}</h3>
              {p.menu.showFoodStatus && o.status && (
                <span className="cd-status-chip">{human(o.status)}</span>
              )}
            </div>
            <OrderLines order={o} currency={p.menu.currency} />
          </article>
        ))}
        <OrderPager p={p} />
      </div>
    </section>
  );
}
