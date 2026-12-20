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

export default function Bistro({ vm }) {
  const { menu, tab, go } = vm;
  const tabs = [
    ["home", "home", "Menu"],
    ["cart", "cart", "Cart"],
    ["payment", "payment", vm.session.pending ? "My order" : "Orders & bill"],
  ];
  return (
    <div className="custom-design bistro-app" data-design="CUSTOM_BISTRO">
      <header className="bistro-header cd-screen-top">
        <div className="bistro-header-inner">
          <div className="bistro-identity">
            <div className="bistro-logo">
              <RestaurantImage
                path={menu.logoUrl}
                name={menu.restaurantName}
                fallback={<Icon name="brand" size={25} />}
              />
            </div>
            <div>
              <strong>{menu.restaurantName}</strong>
              <small>{menu.tableName}</small>
            </div>
          </div>
          <nav className="bistro-nav cd-nav" aria-label="Customer navigation">
            {tabs.map(([key, glyph, label]) => (
              <button
                key={key}
                type="button"
                aria-current={tab === key ? "page" : undefined}
                onClick={() => go(key)}
              >
                <Icon name={glyph} size={21} />
                <span>{label}</span>
                {key === "cart" && vm.count > 0 && <b>{vm.count}</b>}
              </button>
            ))}
          </nav>
          <div className="bistro-service cd-service">
            <button
              type="button"
              className="bistro-waiter"
              aria-label="Call waiter"
              disabled={vm.waiterDisabled}
              onClick={vm.callWaiter}
            >
              <Icon name="waiter" /> <span>Call waiter</span>
            </button>
            {vm.canRequestWater && (
              <button
                type="button"
                className="bistro-water"
                aria-label="Request water"
                disabled={vm.waterDisabled}
                onClick={vm.callWater}
              >
                <Icon name="water" /> <span>Water</span>
              </button>
            )}
          </div>
        </div>
      </header>
      <main className="bistro-main">
        <GuestStatus vm={vm} />
        {tab === "home" ? (
          <Home vm={vm} />
        ) : tab === "cart" ? (
          <Cart vm={vm} />
        ) : (
          <Payment vm={vm} />
        )}
      </main>
      {tab === "home" && vm.count > 0 && (
        <button
          className="bistro-mobile-cart cd-fixed"
          onClick={() => go("cart")}
        >
          <Icon name="cart" />
          <span>
            {vm.count} {vm.count === 1 ? "item" : "items"}
          </span>
          <strong>{money(vm.total, menu.currency)}</strong>
          <Icon name="next" />
        </button>
      )}
    </div>
  );
}
