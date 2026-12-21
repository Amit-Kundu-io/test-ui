import { PointsBalance } from "./components/PointsBalance";
import ReviewLinks from "./components/ReviewLinks";
import { Prices, PayOnline } from "../components/Prices";
import React, { useState } from "react";
import { ThemeIcon } from "./themes/icons";
import { human, money } from "../api";
import { Pager, Loading } from "../components/Paging";
import { useLocalPage } from "./core/useLocalPage";
import { useCheckout } from "./core/useCheckout";
import { paymentStage } from "./core/checkoutModel";

function Checkout({ menu, session, alreadyRequested }) {
  const {
    reuse,
    join,
    setJoin,
    form,
    update,
    phoneValid,
    joining,
    requested,
    estimatedPoints,
    linked,
    redeemRequested,
    clearLoyalty,
    disabled,
    payable,
    submit,
  } = useCheckout(menu, session, alreadyRequested);
  return (
    <article className="checkout-card">
      <h3>Request payment</h3>
      <p>
        The restaurant will prepare your bill and collect payment at your table.
      </p>
      {!payable && (
        <p role="status">Place an order before requesting payment.</p>
      )}
      <form onSubmit={submit}>
        {menu.loyaltyEnabled && (
          <div className="loyalty-card">
            <div className="row">
              <ThemeIcon name="rewards" size={24} />
              <div>
                <h3>Earn dining rewards</h3>
                <p>
                  1 point per {money(menu.loyaltySpendPerPoint, menu.currency)}{" "}
                  paid. Save points for your next visit.
                </p>
              </div>
            </div>
            <PointsBalance
              linked={linked}
              balance={session.feed.data?.loyaltyBalance}
            />
            {linked && (
              <p role="status">
                Rewards linked to this visit.{" "}
                {redeemRequested
                  ? "Discount requested."
                  : "Earn points after payment."}
                <button
                  type="button"
                  className="light"
                  disabled={session.busy}
                  onClick={clearLoyalty}
                >
                  Remove rewards
                </button>
              </p>
            )}
            <label className="check-row">
              <input
                type="checkbox"
                checked={join}
                onChange={(e) => setJoin(e.target.checked)}
              />{" "}
              Join or use restaurant rewards (optional)
            </label>
            {join && (
              <>
                <p>
                  Estimated rewards: <b>{estimatedPoints} points</b> before
                  discounts. Points are credited after full payment.
                </p>
                {reuse ? (
                  <p>
                    We’ll use the name and mobile number from your first order
                    for rewards.
                  </p>
                ) : (
                  <>
                    <label>
                      Name
                      <input
                        value={form.name}
                        required
                        maxLength={100}
                        autoComplete="name"
                        onChange={(e) => update("name", e.target.value)}
                      />
                    </label>
                    <label>
                      Mobile number
                      <input
                        value={form.phone}
                        required
                        type="tel"
                        maxLength={30}
                        autoComplete="tel"
                        inputMode="tel"
                        placeholder="+91 98765 43210"
                        onChange={(e) => update("phone", e.target.value)}
                      />
                    </label>
                    {form.phone && !phoneValid && (
                      <p role="alert">
                        Enter a valid mobile number, including country code if
                        needed.
                      </p>
                    )}
                  </>
                )}
                <label className="check-row">
                  <input
                    type="checkbox"
                    checked={form.redeem}
                    onChange={(e) => update("redeem", e.target.checked)}
                  />{" "}
                  Request a points discount (staff will verify)
                </label>
                <p className="fine-print">
                  Your name and number are saved only for this restaurant's
                  rewards. You can request payment without joining.
                </p>
              </>
            )}
          </div>
        )}
        <button disabled={disabled} className="full">
          <ThemeIcon name="payment" size={19} />
          {requested ? "Update payment request" : "Request payment"}
        </button>
      </form>
      {requested && (
        <p className="success-message" role="status">
          Payment requested. Your server has been notified.
        </p>
      )}
    </article>
  );
}
function Receipt({ bill, end, links, balance }) {
  return (
    <article className="receipt checkout-card">
      <h2>Your bill</h2>
      <p>{bill.billNumber}</p>
      {bill.items.map((x, i) => (
        <div key={i} className="row cart-line">
          <span className="grow">
            {x.quantity} × {x.name}
          </span>
          <b>{money(x.amount, bill.currency)}</b>
        </div>
      ))}
      <div className="row">
        <span className="grow">Subtotal</span>
        {money(bill.subtotal, bill.currency)}
      </div>
      <div className="row">
        <span className="grow">
          GST / tax ({(bill.taxBasisPoints || 0) / 100}%)
        </span>
        {money(bill.tax, bill.currency)}
      </div>
      <Prices value={bill} />
      <PayOnline bill={bill} />
      <PointsBalance balance={balance} bill={bill} />
      <ReviewLinks links={links} paid={bill.paid} />
      {bill.loyaltyDiscount > 0 && (
        <div className="row">
          <span className="grow">Loyalty discount</span>−{" "}
          {money(bill.loyaltyDiscount, bill.currency)}
        </div>
      )}
      <div className="row total-row">
        <b className="grow">Total</b>
        <h3>{money(bill.total, bill.currency)}</h3>
      </div>
      <div
        className={"bill-status " + (bill.paid ? "paid" : "due")}
        role="status"
      >
        <ThemeIcon name={bill.paid ? "done" : "pending"} size={22} />
        <div>
          {bill.paid ? "Paid in full" : "Awaiting payment"}
          <small>
            {bill.paid
              ? "Thank you for dining with us!" +
                (balance == null && bill.loyaltyEarned > 0
                  ? " You earned " + bill.loyaltyEarned + " points."
                  : "")
              : "Balance " +
                money(bill.balanceDue, bill.currency) +
                " · pay your server or use Pay online."}
          </small>
        </div>
      </div>
      <div className="row">
        <button onClick={() => window.print()}>
          <ThemeIcon name="print" />
          Print receipt
        </button>
        {bill.paid && (
          <button className="light" onClick={end}>
            <ThemeIcon name="done" />
            End visit
          </button>
        )}
      </div>
    </article>
  );
}
export default function Payment({ menu, session, onMenu }) {
  const [activation, setActivation] = useState("");
  const { pending, pendingQuery, visit, active, feed, save } = session;
  const orderPage = useLocalPage(feed.data?.orders || [], 10);
  const stage = paymentStage(session);
  if (stage === "pending") {
    const latest = pendingQuery.data || visit;
    const unavailable = [401, 404].includes(pendingQuery.error?.status);
    const ended = unavailable || ["REJECTED", "EXPIRED"].includes(latest.state);
    return (
      <article className="empty narrow-content">
        <ThemeIcon name="pending" size={40} />
        <h2>
          {unavailable
            ? "Previous order is no longer available"
            : ended
              ? human(latest.state)
              : "Order sent to staff"}
        </h2>
        {ended ? (
          <>
            <p>Start a new order from the menu.</p>
            <button
              onClick={() => {
                save(null);
                onMenu();
              }}
            >
              Start again
            </button>
          </>
        ) : (
          <>
            {latest.confirmationCode && menu.requireOrderCode && (
              <div className="confirmation-code">{latest.confirmationCode}</div>
            )}
            <p>
              {menu.requireOrderCode
                ? "Show your confirmation code to the waiter."
                : "Your waiter will review the order. No security code is needed."}
            </p>
            {latest.expiresAt && (
              <p>
                Available for approval until{" "}
                {new Date(latest.expiresAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
                .
              </p>
            )}
            {pendingQuery.error && (
              <>
                <p role="alert">{pendingQuery.error.message}</p>
                <button
                  onClick={() => {
                    pendingQuery.refetch();
                    pendingQuery.reconnect();
                  }}
                >
                  Retry connection
                </button>
              </>
            )}
          </>
        )}
        {latest.quote && (
          <section className="pending-quote" aria-label="Submitted order">
            <h3>Your submitted order</h3>
            {latest.quote.items.map((item, i) => (
              <div key={i} className="row cart-line">
                <span className="grow">
                  {item.quantity} × {item.name}
                  {item.note && <small>{item.note}</small>}
                </span>
                <b>{money(item.quantity * item.unitPrice, menu.currency)}</b>
              </div>
            ))}
            <div className="row total-row">
              <b className="grow">Subtotal</b>
              <b>{money(latest.quote.subtotal, menu.currency)}</b>
            </div>
            {!ended && (
              <p>Payment becomes available once staff approves this order.</p>
            )}
          </section>
        )}
      </article>
    );
  }
  if (stage === "empty")
    return (
      <section className="narrow-content">
        <article className="empty">
          <ThemeIcon name="payment" size={38} />
          <h2>No orders yet</h2>
          <p>Choose dishes and place an order to start your visit.</p>
          <button onClick={onMenu}>
            <ThemeIcon name="back" />
            Browse menu
          </button>
        </article>
        <details className="panel">
          <summary>Already dining? Join a staff-opened table</summary>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              session.claim(activation.trim());
            }}
          >
            <label>
              Activation code from staff
              <input
                value={activation}
                onChange={(e) => setActivation(e.target.value)}
                required
                pattern="[A-Za-z0-9_-]{22}"
              />
            </label>
            <button disabled={session.busy}>Join visit</button>
          </form>
        </details>
      </section>
    );
  if (stage === "error")
    return (
      <article>
        <p role="alert">{feed.error.message}</p>
        <button
          onClick={() => {
            feed.refetch();
            feed.reconnect();
          }}
        >
          Retry
        </button>
        {[401, 404].includes(feed.error.status) && (
          <button className="light" onClick={() => save(null)}>
            Clear expired visit
          </button>
        )}
      </article>
    );
  if (stage === "loading") return <Loading label="Loading orders…" rows={2} />;
  const { orders = [], summary, requests = [], bill } = feed.data;
  if (stage === "receipt")
    return (
      <section className="narrow-content">
        <Receipt
          links={feed.data.reviewLinks}
          balance={feed.data.loyaltyBalance}
          bill={bill}
          end={() => {
            save(null);
            onMenu();
          }}
        />
      </section>
    );
  const alreadyRequested = requests.some((x) => x.type === "REQUEST_BILL");
  return (
    <section className="narrow-content">
      <div className="section-heading">
        <div>
          <h2>Orders & payment</h2>
          <p>All of your table's orders in one place.</p>
        </div>
        <span className="pill">{feed.live ? "Live" : "Updating"}</span>
      </div>
      {orderPage.items.map((o, i) => (
        <article key={o.id}>
          <div className="row">
            <h3 className="grow">Order {orderPage.offset + i + 1}</h3>
            {menu.showFoodStatus && o.status && (
              <span className="pill">{human(o.status)}</span>
            )}
          </div>
          {o.items.map((x, j) => (
            <div key={j} className="row cart-line">
              <span className="grow">
                {x.quantity} × {x.name}
              </span>
              <b>{money(x.unitPrice * x.quantity, menu.currency)}</b>
            </div>
          ))}
          <div className="row">
            <span className="grow">Subtotal</span>
            <b>{money(o.subtotal, menu.currency)}</b>
          </div>
        </article>
      ))}
      <Pager
        page={orderPage.page}
        setPage={orderPage.setPage}
        more={orderPage.more}
      />
      <Prices full value={summary} />
      {summary && (
        <article className="row">
          <div className="grow">
            <h3>Estimated total</h3>
            <p>Including estimated tax</p>
          </div>
          <h2>{money(summary.estimatedTotal, summary.currency)}</h2>
        </article>
      )}
      <Checkout
        menu={menu}
        session={session}
        alreadyRequested={alreadyRequested}
      />
    </section>
  );
}
