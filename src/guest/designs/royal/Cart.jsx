import React from "react";
import { money } from "../../../api";
import { useCartScreen } from "../../core/useCartScreen";
import { Quantity, CartNote, CartBlocked } from "../shared/Parts";
import Icon from "./Icons";
export default function Cart({ vm }) {
  const c = useCartScreen({ ...vm, busy: vm.session.busy });
  return (
    <div className="royal-folio">
      <div className="royal-folio-head">
        <Icon name="cart" size={32} />
        <h2>Your selection</h2>
      </div>
      {!c.lines.length ? (
        <div className="cd-empty">
          <p>No dishes selected.</p>
          <button onClick={() => vm.go("home")}>Return to menu</button>
        </div>
      ) : (
        <div className="royal-cart-grid">
          <section className="royal-cart-list">
            <div className="royal-cart-head">
              <span>Selected course</span>
              <span>Amount</span>
            </div>
            {c.lines.map((d, i) => (
              <article className="royal-cart-line" key={d.id}>
                <div>
                  <small>{String(i + 1).padStart(2, "0")}</small>
                  <h3>{d.name}</h3>
                  <Quantity
                    vm={vm}
                    dish={d}
                    Icon={Icon}
                    disabled={vm.session.busy}
                  />
                </div>
                <b>{money(d.price * vm.cart[d.id], vm.menu.currency)}</b>
              </article>
            ))}
            <CartNote model={c} />
          </section>
          <aside className="royal-cart-totals cd-stack">
            <h3>Order summary</h3>
            <div className="cd-total">
              <span>Subtotal</span>
              <strong>{money(c.subtotal, vm.menu.currency)}</strong>
            </div>
            <p>Tax and discounts are calculated on the bill.</p>
            <CartBlocked vm={vm} />
            <button disabled={!c.canSubmit} onClick={c.placeOrder}>
              <Icon name="order" />
              {vm.session.busy ? "Sending…" : "Place order"}
            </button>
            <button className="cd-secondary" onClick={() => vm.go("home")}>
              <Icon name="back" /> Continue selecting
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
