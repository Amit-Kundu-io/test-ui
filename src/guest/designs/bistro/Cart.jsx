import React from "react";
import { money } from "../../../api";
import { useCartScreen } from "../../core/useCartScreen";
import { Quantity, CartNote, CartBlocked } from "../shared/Parts";
import Icon from "./Icons";

export default function Cart({ vm }) {
  const c = useCartScreen({ ...vm, busy: vm.session.busy });
  return (
    <>
      <div className="bistro-heading">
        <div>
          <h1>Your cart</h1>
          <p>{vm.menu.tableName} · Review before placing your order.</p>
        </div>
        <button className="cd-secondary" onClick={() => vm.go("home")}>
          <Icon name="back" /> Menu
        </button>
      </div>
      {c.lines.length === 0 ? (
        <section className="bistro-panel cd-empty">
          <Icon name="cart" size={38} />
          <h2>Your cart is empty</h2>
          <button onClick={() => vm.go("home")}>Browse menu</button>
        </section>
      ) : (
        <div className="bistro-checkout-layout">
          <section className="bistro-panel cd-stack">
            <h2>Your selections</h2>
            {c.lines.map((d) => (
              <div className="bistro-cart-line" key={d.id}>
                <div>
                  <h3>{d.name}</h3>
                  <p>{money(d.price, vm.menu.currency)} each</p>
                  <Quantity
                    vm={vm}
                    dish={d}
                    Icon={Icon}
                    disabled={vm.session.busy}
                  />
                </div>
                <strong>
                  {money(vm.cart[d.id] * d.price, vm.menu.currency)}
                </strong>
              </div>
            ))}
            <CartNote model={c} />
          </section>
          <section className="bistro-panel cd-stack bistro-checkout-summary">
            <h2>Order summary</h2>
            <div className="bistro-total">
              <span>Subtotal</span>
              <strong>{money(c.subtotal, vm.menu.currency)}</strong>
            </div>
            <p>Tax and discounts appear on your final bill.</p>
            <CartBlocked vm={vm} />
            <button
              className="bistro-primary"
              disabled={!c.canSubmit}
              onClick={c.placeOrder}
            >
              <Icon name="order" />
              {vm.session.busy ? "Sending…" : "Place order"}
            </button>
          </section>
        </div>
      )}
    </>
  );
}
