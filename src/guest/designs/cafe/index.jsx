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

export default function Cafe({ vm }) {
  const { menu, tab, go } = vm;
  return (
    <div className="custom-design cafe-app" data-design="CUSTOM_CAFE">
      <header className="cafe-header cd-screen-top">
        <div className="cafe-brand">
          <RestaurantImage
            path={menu.logoUrl}
            name={menu.restaurantName}
            fallback={<Icon name="brand" size={40} />}
          />
          <div>
            <strong>{menu.restaurantName}</strong>
            <small>{menu.tableName} · Dine in</small>
          </div>
        </div>
        <button
          className="cafe-basket"
          aria-label={"Cart, " + vm.count + " items"}
          onClick={() => go("cart")}
        >
          <Icon name="cart" size={24} />
          <span>{vm.count}</span>
        </button>
      </header>
      <main className="cafe-main">
        <nav className="cafe-tabs cd-nav" aria-label="Customer navigation">
          <button
            aria-current={tab === "home" ? "page" : undefined}
            onClick={() => go("home")}
          >
            <Icon name="home" /> Menu
          </button>
          <button
            aria-current={tab === "payment" ? "page" : undefined}
            onClick={() => go("payment")}
          >
            <Icon name="payment" />{" "}
            {vm.session.pending ? "My order" : "Orders & bill"}
          </button>
        </nav>
        <GuestStatus vm={vm} />
        {tab === "home" ? (
          <Home vm={vm} />
        ) : tab === "cart" ? (
          <Cart vm={vm} />
        ) : (
          <Payment vm={vm} />
        )}
      </main>
      <div className="cafe-float cd-fixed">
        <div className="cafe-service cd-service">
          <button
            aria-label="Call waiter"
            className="cd-secondary"
            disabled={vm.waiterDisabled}
            onClick={vm.callWaiter}
          >
            <Icon name="waiter" size={24} />
            <span>Waiter</span>
          </button>
          {vm.canRequestWater && (
            <button
              className="cd-secondary"
              disabled={vm.waterDisabled}
              onClick={vm.callWater}
            >
              <Icon name="water" /> Water
            </button>
          )}
        </div>
        {tab === "home" && vm.count > 0 && (
          <button className="cafe-review" onClick={() => go("cart")}>
            <Icon name="cart" />
            <span>
              {vm.count} in basket · {money(vm.total, menu.currency)}
            </span>
            <Icon name="next" />
          </button>
        )}
      </div>
    </div>
  );
}
