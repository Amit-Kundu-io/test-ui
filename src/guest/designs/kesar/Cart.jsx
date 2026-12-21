import React from "react";
import { money } from "../../../api";
import { useCartScreen } from "../../core/useCartScreen";
import { CartNote, CartBlocked } from "../shared/Parts";
import Icon from "./Icons";
import { DietMark, Photo, Stepper } from "./parts";
import { price } from "./format";

export default function Cart({ vm }) {
  const c = useCartScreen({ ...vm, busy: vm.session.busy });
  const cur = vm.menu.currency;
  return (
    <div className="k-page k-cart">
      <header className="k-page-head">
        <button type="button" className="k-back" aria-label="Back to menu" onClick={() => vm.go("home")}>
          <Icon name="back" />
        </button>
        <div>
          <h1>Your cart</h1>
          <p>{vm.menu.tableName} · {vm.count} {vm.count === 1 ? "item" : "items"}</p>
        </div>
      </header>
      {!c.lines.length ? (
        <div className="k-empty">
          <Icon name="bag" size={38} />
          <h3>Your cart is empty</h3>
          <p>Add a few dishes and they will show up here.</p>
          <button type="button" onClick={() => vm.go("home")}>Browse the menu</button>
        </div>
      ) : (
        <>
          <ul className="k-lines">
            {c.lines.map((d) => (
              <li key={d.id}>
                <Photo item={d} className="sm" />
                <div className="k-line-main">
                  <h3><DietMark diet={d.diet} /> <span>{d.name}</span></h3>
                  <small>{price(d.price, cur)} each</small>
                  <Stepper vm={{ ...vm, disabled: vm.session.busy }} dish={d} />
                </div>
                <b>{price(d.price * vm.cart[d.id], cur)}</b>
              </li>
            ))}
          </ul>
          <CartNote model={c} />
          <CartBlocked vm={vm} />
          <p className="k-fine">Tax and any discounts are added on your final bill.</p>
          <div className="k-checkout">
            <div>
              <small>Subtotal</small>
              <strong>{money(c.subtotal, cur)}</strong>
            </div>
            <button type="button" disabled={!c.canSubmit} onClick={c.placeOrder}>
              {vm.session.busy ? "Sending…" : "Place order"} <Icon name="next" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
