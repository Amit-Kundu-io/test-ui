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

const Head = ({ icon, title, sub }) => (
  <header className="k-page-head plain">
    <div className="k-head-icon"><Icon name={icon} size={24} /></div>
    <div>
      <h1>{title}</h1>
      {sub && <p>{sub}</p>}
    </div>
  </header>
);
function Orders({ p }) {
  return (
    <section className="k-stack" aria-label="Orders for your table">
      {p.orders.map((o, i) => (
        <article key={o.id} className="k-order" data-status={p.menu.showFoodStatus ? o.status : undefined}>
          <div className="k-order-head">
            <b>Order {p.orderPage.offset + i + 1}</b>
            {p.menu.showFoodStatus && o.status && (
              <span className="k-status">{human(o.status)}</span>
            )}
          </div>
          <OrderLines order={o} currency={p.menu.currency} />
        </article>
      ))}
      <OrderPager p={p} />
    </section>
  );
}
export default function Payment({ vm, view = "orders", onView }) {
  const p = usePaymentScreen(vm);
  if (p.stage === "pending")
    return (
      <div className="k-page">
        <Head icon="pending" title={<PendingTitle p={p} />} sub={vm.menu.tableName} />
        {!p.ended && (
          <ol className="k-steps" aria-label="Order progress">
            <li data-done>Sent to staff</li>
            <li aria-current="step">Waiting for approval</li>
            <li>Kitchen starts</li>
          </ol>
        )}
        <section className="k-card-plain k-stack">
          <PendingDetails p={p} />
          {p.ended && <button type="button" onClick={p.end}>Start again</button>}
        </section>
      </div>
    );
  if (p.stage !== "checkout" && p.stage !== "receipt")
    return (
      <div className="k-page">
        <VisitIssue p={p} Icon={Icon} />
      </div>
    );
  const receipt = p.stage === "receipt";
  if (view === "orders")
    return (
      <div className="k-page">
        <Head icon="order" title="Your orders" sub={`${vm.menu.tableName} · live status`} />
        {p.orders.length ? <Orders p={p} /> : <p className="k-fine">No orders yet.</p>}
        <button type="button" className="k-wide" onClick={() => onView?.("bill")}>
          {receipt ? "View your bill" : "Ready to pay? Go to bill"} <Icon name="next" />
        </button>
      </div>
    );
  return (
    <div className={"k-page" + (receipt ? " cd-receipt" : "")}>
      {receipt ? (
        <>
          <Head icon="bill" title="Your bill" sub={p.bill.billNumber} />
          <section className={"k-bill-status " + (p.bill.paid ? "paid" : "due")} role="status">
            <Icon name={p.bill.paid ? "done" : "pending"} size={24} />
            <div>
              <b>{p.bill.paid ? "Payment received" : "Awaiting payment"}</b>
              <span>
                {p.bill.paid
                  ? "Thank you for dining with us."
                  : `Balance ${money(p.bill.balanceDue, p.bill.currency)}`}
              </span>
            </div>
          </section>
          <section className="k-card-plain k-stack k-paper">
            <h3 className="k-sr">Receipt</h3>
            <ReceiptDetails p={p} />
            <div className="k-actions">
              <button type="button" className="k-ghost" onClick={p.print}>
                <Icon name="print" /> Print receipt
              </button>
              {p.bill.paid && (
                <button type="button" onClick={p.end}>
                  <Icon name="done" /> End visit
                </button>
              )}
            </div>
          </section>
        </>
      ) : (
        <form className="k-stack" onSubmit={p.checkout.submit}>
          <Head icon="bill" title="Your bill" sub="Pay at the table when you are ready" />
          {p.summary && (
            <section className="k-estimate">
              <small>Estimated total with tax</small>
              <strong>{money(p.summary.estimatedTotal, p.summary.currency)}</strong>
            </section>
          )}
          <CheckoutFields p={p} Icon={Icon} />
          <button type="submit" className="k-wide" disabled={p.checkout.disabled}>
            <Icon name="bill" />
            {p.checkout.requested ? "Update payment request" : "Request payment"}
          </button>
          <PaymentNotice p={p} />
          <button type="button" className="k-ghost k-wide" onClick={() => onView?.("orders")}>
            <Icon name="back" /> Back to orders
          </button>
        </form>
      )}
    </div>
  );
}
