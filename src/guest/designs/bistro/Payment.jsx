import React from "react";
import { money, human } from "../../../api";
import { usePaymentScreen } from "../../core/usePaymentScreen";
import {
  PendingTitle,
  PendingDetails,
  ReceiptDetails,
  VisitIssue,
  OrderLines,
  CheckoutFields,
  PaymentNotice,
  OrderPager,
} from "../shared/Parts";
import Icon from "./Icons";

export default function Payment({ vm }) {
  const p = usePaymentScreen(vm);
  if (p.stage === "pending")
    return (
      <section className="bistro-panel bistro-receipt cd-stack">
        <div className="bistro-state-icon">
          <Icon name="pending" size={32} />
        </div>
        <h1>
          <PendingTitle p={p} />
        </h1>
        <PendingDetails p={p} />
        {p.ended && <button onClick={p.end}>Start again</button>}
      </section>
    );
  if (p.stage === "receipt")
    return (
      <section className="bistro-panel bistro-receipt cd-stack cd-receipt">
        <div className="bistro-state-icon">
          <Icon name={p.bill.paid ? "done" : "payment"} size={32} />
        </div>
        <h1>{p.menu.restaurantName}</h1>
        <ReceiptDetails p={p} />
        <div className="cd-actions">
          <button onClick={p.print}>
            <Icon name="print" /> Print receipt
          </button>
          {p.bill.paid && (
            <button className="cd-secondary" onClick={p.end}>
              End visit
            </button>
          )}
        </div>
      </section>
    );
  if (p.stage !== "checkout")
    return (
      <section className="bistro-panel">
        <VisitIssue p={p} Icon={Icon} />
      </section>
    );
  return (
    <>
      <div className="bistro-heading">
        <div>
          <h1>Orders & bill</h1>
          <p>{p.menu.tableName}</p>
        </div>
      </div>
      <div className="bistro-checkout-layout">
        <div className="cd-stack">
          {p.orders.length === 0 && (
            <section className="bistro-panel">
              <p>No orders yet.</p>
              <button onClick={p.onMenu}>Browse menu</button>
            </section>
          )}
          {p.orders.map((o, index) => (
            <article key={o.id} className="bistro-panel cd-stack">
              <div className="bistro-order-title">
                <h2>Order {p.orderPage.offset + index + 1}</h2>
                {p.menu.showFoodStatus && o.status && (
                  <span className="cd-status-chip">{human(o.status)}</span>
                )}
              </div>
              <OrderLines order={o} currency={p.menu.currency} />
            </article>
          ))}
          <OrderPager p={p} />
        </div>
        <form
          className="bistro-panel bistro-checkout-summary cd-stack"
          onSubmit={p.checkout.submit}
        >
          <h2>Payment</h2>
          {p.summary && (
            <div className="bistro-total">
              <span>Estimated total incl. tax</span>
              <strong>
                {money(p.summary.estimatedTotal, p.summary.currency)}
              </strong>
            </div>
          )}
          <CheckoutFields p={p} Icon={Icon} />
          <button className="bistro-primary" disabled={p.checkout.disabled}>
            <Icon name="payment" />
            {p.checkout.requested
              ? "Update payment request"
              : "Request payment"}
          </button>
          <PaymentNotice p={p} />
        </form>
      </div>
    </>
  );
}
