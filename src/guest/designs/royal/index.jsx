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
export default function Royal({ vm }) {
  const { menu, tab, go } = vm;
  return (
    <div className="custom-design royal-app" data-design="CUSTOM_ROYAL">
      <header className="royal-masthead cd-screen-top">
        <div className="royal-ornament" aria-hidden="true" />
        <RestaurantImage
          path={menu.logoUrl}
          name={menu.restaurantName}
          fallback={<Icon name="brand" size={48} />}
        />
        <div>
          <h1>{menu.restaurantName}</h1>
          <p>{menu.tableName} · Dining menu</p>
        </div>
        <div className="royal-ornament" aria-hidden="true" />
      </header>
      <div className="royal-layout">
        <aside className="royal-sidebar">
          <nav aria-label="Customer navigation" className="royal-nav cd-nav">
            {[
              ["home", "home", "The menu"],
              ["cart", "cart", "Your selection"],
              [
                "payment",
                "payment",
                vm.session.pending ? "Submitted order" : "Your bill",
              ],
            ].map(([key, icon, label]) => (
              <button
                key={key}
                aria-current={tab === key ? "page" : undefined}
                onClick={() => go(key)}
              >
                <Icon name={icon} />
                <span>{label}</span>
                {key === "cart" && vm.count > 0 && <b>{vm.count}</b>}
              </button>
            ))}
          </nav>
          <section className="royal-service cd-service">
            <h3>Table service</h3>
            <button disabled={vm.waiterDisabled} onClick={vm.callWaiter}>
              <Icon name="waiter" /> Call waiter
            </button>
            {vm.canRequestWater && (
              <button disabled={vm.waterDisabled} onClick={vm.callWater}>
                <Icon name="water" /> Water
              </button>
            )}
          </section>
          {vm.count > 0 && tab === "home" && (
            <div className="royal-selection cd-fixed">
              <small>Your selection</small>
              <strong>{money(vm.total, menu.currency)}</strong>
              <button onClick={() => go("cart")}>
                Review <Icon name="next" />
              </button>
            </div>
          )}
        </aside>
        <main className="royal-main">
          <GuestStatus vm={vm} />
          {tab === "home" ? (
            <Home vm={vm} />
          ) : tab === "cart" ? (
            <Cart vm={vm} />
          ) : (
            <Payment vm={vm} />
          )}
        </main>
      </div>
    </div>
  );
}
