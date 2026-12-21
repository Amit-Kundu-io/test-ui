import { PointsBalance } from "../../components/PointsBalance";
import ReviewLinks from "../../components/ReviewLinks";
import { GuestDetails } from "../../components/GuestDetails";
import { Prices, PayOnline } from "../../../components/Prices";
import React from "react";
import { Pager, Loading } from "../../../components/Paging";
import { human, money } from "../../../api";

// These are optional small UI primitives. Designs may replace all of their markup.
export function Search({ model, Icon }) {
  return (
    <label className="cd-search">
      <Icon name="search" />
      <input
        type="search"
        aria-label="Search menu"
        placeholder="Find a dish…"
        value={model.search}
        onChange={(e) => model.setSearch(e.target.value)}
      />
    </label>
  );
}
export function DietFilter({ model }) {
  return (
    <label className="cd-diet">
      <span>Diet</span>
      <select
        aria-label="Filter by diet"
        value={model.diet}
        onChange={(e) => model.setDiet(e.target.value)}
      >
        <option value="">All</option>
        <option value="VEG">Vegetarian</option>
        <option value="NON_VEG">Non-veg</option>
        <option value="EGG">Egg</option>
      </select>
    </label>
  );
}
export function DietTag({ dish }) {
  return (
    <span className={"cd-tag " + dish.diet}>
      <i aria-hidden="true" />
      {human(dish.diet)}
    </span>
  );
}
export function NoDishes({ model }) {
  return (
    <div className="cd-empty">
      <h3>No matching dishes</h3>
      <button type="button" onClick={model.reset}>
        Clear filters
      </button>
    </div>
  );
}
export function Quantity({
  vm,
  dish,
  Icon,
  kind = "Add",
  disabled = vm.disabled,
}) {
  const n = vm.cart[dish.id] || 0;
  return (
    <div className="cd-quantity">
      {n > 0 && (
        <>
          <button
            type="button"
            aria-label={"Remove " + dish.name}
            disabled={disabled}
            onClick={() => vm.adjust(dish.id, -1)}
          >
            <Icon name="remove" />
          </button>
          <output aria-live="polite">{n}</output>
        </>
      )}
      <button
        type="button"
        className="cd-add"
        aria-label={"Add " + dish.name}
        disabled={disabled || n >= 20}
        onClick={() => vm.adjust(dish.id, 1)}
      >
        <Icon name="add" />
        {n === 0 && kind}
      </button>
    </div>
  );
}
export function CartNote({ model }) {
  return (
    <>
      <GuestDetails contact={model.contact} />
      <label className="cd-note">
        Kitchen note (optional)
        <textarea
          maxLength={500}
          placeholder="Allergies, spice level, preferences…"
          value={model.note}
          onChange={(e) => model.setNote(e.target.value)}
        />
      </label>
    </>
  );
}
export function CartBlocked({ vm }) {
  return (
    vm.blocked && (
      <p role="status">
        Wait for your current order approval or finish your visit first.
      </p>
    )
  );
}
export function CheckoutFields({ p, Icon }) {
  if (!p.menu.loyaltyEnabled) return <Prices full value={p.summary} />;
  const c = p.checkout;
  return (
    <div className="cd-rewards">
      <Prices full value={p.summary} />
      <h3>
        <Icon name="rewards" /> Earn dining rewards
      </h3>
      <p>
        1 point per {money(p.menu.loyaltySpendPerPoint, p.menu.currency)} paid.
      </p>
      <PointsBalance linked={c.linked} balance={p.loyaltyBalance} />
      {c.linked && (
        <p role="status">
          Rewards linked to this visit.{" "}
          {c.redeemRequested
            ? "Discount requested."
            : "Earn points after payment."}
          <button
            type="button"
            disabled={p.busy}
            className="light"
            onClick={c.clearLoyalty}
          >
            Remove rewards
          </button>
        </p>
      )}
      <label className="cd-check">
        <input
          type="checkbox"
          checked={c.join}
          onChange={(e) => c.setJoin(e.target.checked)}
        />
        Join or use rewards (optional)
      </label>
      {c.joining && (
        <>
          <p>
            Estimated rewards: <b>{c.estimatedPoints} points</b> before any
            discount. Points are credited after full payment.
          </p>
          <p>
            Staff confirm any requested redemption. Your balance is not exposed
            by entering a mobile number.
          </p>
          {c.reuse ? (
            <p>
              We’ll use the name and mobile number from your first order for
              rewards.
            </p>
          ) : (
            <>
              <label>
                Name
                <input
                  required
                  autoComplete="name"
                  maxLength={100}
                  value={c.form.name}
                  onChange={(e) => c.update("name", e.target.value)}
                />
              </label>
              <label>
                Mobile number
                <input
                  type="tel"
                  required
                  autoComplete="tel"
                  maxLength={30}
                  value={c.form.phone}
                  onChange={(e) => c.update("phone", e.target.value)}
                />
              </label>
              {c.form.phone && !c.phoneValid && (
                <p role="alert">
                  Enter a valid mobile number with country code if needed.
                </p>
              )}
            </>
          )}
          <label className="cd-check">
            <input
              type="checkbox"
              checked={c.form.redeem}
              onChange={(e) => c.update("redeem", e.target.checked)}
            />
            Request points discount (staff verify)
          </label>
          <p>
            Details are saved only for this restaurant’s rewards. Joining is
            optional.
          </p>
        </>
      )}
    </div>
  );
}
export function PaymentNotice({ p }) {
  if (!p.checkout.payable)
    return <p role="status">Place an order before requesting payment.</p>;
  return (
    p.checkout.requested && (
      <p role="status" className="cd-confirmed">
        Payment requested. Your server has been notified.
      </p>
    )
  );
}
export function OrderLines({ order, currency }) {
  return (
    <>
      <ul className="cd-lines">
        {order.items.map((x, i) => (
          <li key={i}>
            <span>
              {x.quantity} × {x.name}
            </span>
            <b>{money(x.quantity * x.unitPrice, currency)}</b>
          </li>
        ))}
      </ul>
      <div className="cd-total">
        <span>Subtotal</span>
        <b>{money(order.subtotal, currency)}</b>
      </div>
    </>
  );
}
export function PendingDetails({ p }) {
  const latest = p.latest;
  return (
    <>
      {!p.ended && (
        <>
          {latest?.confirmationCode && p.menu.requireOrderCode && (
            <strong className="cd-code">{latest.confirmationCode}</strong>
          )}
          <p>
            {p.menu.requireOrderCode
              ? "Show your confirmation code to the waiter."
              : "Your waiter will review the order. No security code is needed."}
          </p>
          {latest?.expiresAt && (
            <p>
              Available for approval until{" "}
              {new Date(latest.expiresAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
              .
            </p>
          )}
          {p.pendingError && (
            <>
              <p role="alert">{p.pendingError}</p>
              <button type="button" onClick={p.retryPending}>
                Retry connection
              </button>
            </>
          )}
        </>
      )}
      {latest?.quote && (
        <section aria-label="Submitted order">
          <h3>Your submitted order</h3>
          <OrderLines order={latest.quote} currency={p.menu.currency} />
          {!p.ended && (
            <p>Payment becomes available once staff approves this order.</p>
          )}
        </section>
      )}
    </>
  );
}
export function PendingTitle({ p }) {
  return p.unavailable
    ? "Previous order is no longer available"
    : p.ended
      ? human(p.latest.state)
      : "Order sent to staff";
}
export function ReceiptDetails({ p }) {
  const b = p.bill;
  return (
    <>
      <p>{b.billNumber}</p>
      <ul className="cd-lines">
        {b.items.map((x, i) => (
          <li key={i}>
            <span>
              {x.quantity} × {x.name}
            </span>
            <b>{money(x.amount, b.currency)}</b>
          </li>
        ))}
      </ul>
      <Prices value={b} />
      <PayOnline bill={b} />
      <dl className="cd-receipt-totals">
        <div>
          <dt>Subtotal</dt>
          <dd>{money(b.subtotal, b.currency)}</dd>
        </div>
        <div>
          <dt>GST / tax ({(b.taxBasisPoints || 0) / 100}%)</dt>
          <dd>{money(b.tax, b.currency)}</dd>
        </div>
        {b.loyaltyDiscount > 0 && (
          <div>
            <dt>Loyalty discount</dt>
            <dd>− {money(b.loyaltyDiscount, b.currency)}</dd>
          </div>
        )}
        <div className="cd-total">
          <dt>Total</dt>
          <dd>{money(b.total, b.currency)}</dd>
        </div>
        <div>
          <dt>Balance due</dt>
          <dd>{money(b.balanceDue, b.currency)}</dd>
        </div>
      </dl>
      <PointsBalance balance={p.loyaltyBalance} bill={b} />
      <ReviewLinks links={p.reviewLinks} paid={b.paid} />
      <h3>{b.paid ? "Paid in full" : "Awaiting payment"}</h3>
      {b.paid && p.loyaltyBalance == null && b.loyaltyEarned > 0 && (
        <p>You earned {b.loyaltyEarned} points.</p>
      )}
    </>
  );
}
export function VisitIssue({ p, Icon }) {
  if (p.stage === "loading")
    return <Loading label="Loading orders…" rows={2} />;
  if (p.stage === "error")
    return (
      <section className="cd-empty">
        <p role="alert">{p.error.message}</p>
        <button type="button" onClick={p.retry}>
          Retry
        </button>
        {[401, 404].includes(p.error.status) && (
          <button type="button" onClick={p.clear}>
            Clear expired visit
          </button>
        )}
      </section>
    );
  return (
    <section className="cd-empty">
      <Icon name="payment" size={40} />
      <h2>No orders yet</h2>
      <p>Choose dishes and place an order to start your visit.</p>
      <button type="button" onClick={p.onMenu}>
        Browse menu
      </button>
      <details>
        <summary>Already dining? Join a staff-opened table</summary>
        <form onSubmit={p.claim}>
          <label>
            Activation code from staff
            <input
              required
              pattern="[A-Za-z0-9_-]{22}"
              value={p.activation}
              onChange={(e) => p.setActivation(e.target.value)}
            />
          </label>
          <button disabled={p.busy}>Join visit</button>
        </form>
      </details>
    </section>
  );
}

export function MenuPager({ model }) {
  return <Pager page={model.page} setPage={model.setPage} more={model.more} />;
}
export function OrderPager({ p }) {
  return <MenuPager model={p.orderPage} />;
}
