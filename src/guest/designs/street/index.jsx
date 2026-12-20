import { RestaurantImage } from "../../../components/Media";
import React from "react";
import Icon from "./Icons";
import Home from "./Home";
import Cart from "./Cart";
import Payment from "./Payment";
import GuestStatus from "../shared/GuestStatus";
import { money } from "../../../api";
import "../shared/base.css";
import "./style.css";
export default function Street({ vm }) {
  const { menu, tab, go } = vm;
  return (
    <div className="custom-design street-app" data-design="CUSTOM_STREET">
      <header className="street-header cd-screen-top">
        <div className="street-brand">
          <RestaurantImage
            path={menu.logoUrl}
            name={menu.restaurantName}
            fallback={<Icon name="brand" size={40} />}
          />
          <div>
            <strong>{menu.restaurantName}</strong>
            <span>{menu.tableName} / Dine in</span>
          </div>
        </div>
        <button
          aria-label="Call waiter"
          onClick={vm.callWaiter}
          disabled={vm.waiterDisabled}
        >
          <Icon name="waiter" /> CALL WAITER
        </button>
      </header>
      <main className="street-main">
        <div className="street-topline cd-screen-top">
          <p>
            {tab === "home"
              ? "Order at your table"
              : tab === "cart"
                ? "Review your order"
                : "Check your order & pay"}
          </p>
          {vm.canRequestWater && (
            <button
              className="cd-secondary cd-service"
              disabled={vm.waterDisabled}
              onClick={vm.callWater}
            >
              <Icon name="water" /> Water
            </button>
          )}
        </div>
        <GuestStatus vm={vm} />
        {tab === "home" ? (
          <Home vm={vm} />
        ) : tab === "cart" ? (
          <Cart vm={vm} />
        ) : (
          <Payment vm={vm} />
        )}
      </main>
      <nav
        className="street-dock cd-fixed cd-nav"
        aria-label="Customer navigation"
      >
        <button
          aria-current={tab === "home" ? "page" : undefined}
          onClick={() => go("home")}
        >
          <Icon name="home" />
          <span>Menu</span>
        </button>
        <button
          className="street-dock-cart"
          aria-current={tab === "cart" ? "page" : undefined}
          onClick={() => go("cart")}
        >
          <Icon name="cart" />
          <span>
            Cart {vm.count > 0 && "(" + vm.count + ")"}
            {vm.count > 0 && <small>{money(vm.total, menu.currency)}</small>}
          </span>
        </button>
        <button
          aria-current={tab === "payment" ? "page" : undefined}
          onClick={() => go("payment")}
        >
          <Icon name="payment" />
          <span>{vm.session.pending ? "Order" : "Pay"}</span>
        </button>
      </nav>
    </div>
  );
}
