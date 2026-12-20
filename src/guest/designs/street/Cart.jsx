import React from "react";
import { money } from "../../../api";
import { useCartScreen } from "../../core/useCartScreen";
import { Quantity, CartNote, CartBlocked } from "../shared/Parts";
import Icon from "./Icons";
export default function Cart({ vm }) {
  const c = useCartScreen({ ...vm, busy: vm.session.busy });
  return (
    <section className="street-cart cd-stack">
      <h2 className="street-large">Your order ticket</h2>
      {c.lines.length === 0 ? (
        <div className="cd-empty">
          <Icon name="cart" size={40} />
          <p>Nothing in your cart yet.</p>
          <button onClick={() => vm.go("home")}>Start ordering</button>
        </div>
      ) : (
        <>
          <div className="street-cart-body">
            <div className="street-cart-total">
              <span>Subtotal</span>
              <strong>{money(c.subtotal, vm.menu.currency)}</strong>
              <small>Before tax & discounts</small>
            </div>
            <div className="street-cart-lines">
              {c.lines.map((d) => (
                <article key={d.id} className="street-cart-line">
                  <div>
                    <h3>{d.name}</h3>
                    <p>{money(d.price, vm.menu.currency)} / each</p>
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
            </div>
          </div>
          <CartBlocked vm={vm} />
          <div className="street-order-action">
            <button className="cd-secondary" onClick={() => vm.go("home")}>
              <Icon name="back" /> Add more
            </button>
            <button disabled={!c.canSubmit} onClick={c.placeOrder}>
              <Icon name="order" />
              {vm.session.busy ? "Sending…" : "Place order"}{" "}
              <Icon name="next" />
            </button>
          </div>
        </>
      )}
    </section>
  );
}
