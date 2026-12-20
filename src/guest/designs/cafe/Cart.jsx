import React from "react";
import { money } from "../../../api";
import { useCartScreen } from "../../core/useCartScreen";
import { Quantity, CartNote, CartBlocked } from "../shared/Parts";
import Icon from "./Icons";
export default function Cart({ vm }) {
  const c = useCartScreen({ ...vm, busy: vm.session.busy });
  return (
    <section className="cafe-cart cd-stack">
      <button className="cd-secondary cafe-back" onClick={() => vm.go("home")}>
        <Icon name="back" /> Back to menu
      </button>
      <h2 className="cd-screen-title">Your basket</h2>
      {c.lines.length === 0 ? (
        <div className="cd-empty">
          <Icon name="cart" size={48} />
          <p>Your basket is empty.</p>
          <button onClick={() => vm.go("home")}>Find something tasty</button>
        </div>
      ) : (
        <>
          <div className="cafe-basket-lines">
            {c.lines.map((d) => (
              <div className="cafe-basket-line" key={d.id}>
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
                <b>{money(d.price * vm.cart[d.id], vm.menu.currency)}</b>
              </div>
            ))}
          </div>
          <CartNote model={c} />
          <div className="cafe-basket-total">
            <span>Subtotal</span>
            <strong>{money(c.subtotal, vm.menu.currency)}</strong>
          </div>
          <p>Tax and discounts appear on your final bill.</p>
          <CartBlocked vm={vm} />
          <button
            className="cafe-submit"
            disabled={!c.canSubmit}
            onClick={c.placeOrder}
          >
            <Icon name="order" /> {vm.session.busy ? "Sending…" : "Place order"}{" "}
            <Icon name="next" />
          </button>
        </>
      )}
    </section>
  );
}
