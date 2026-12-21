import React, { useEffect, useState } from "react";
import { RestaurantImage } from "../../../components/Media";
import GuestStatus from "../shared/GuestStatus";
import Icon from "./Icons";
import Home from "./Home";
import Cart from "./Cart";
import Payment from "./Payment";
import Sheet from "./Sheet";
import { brandStyle, price } from "./format";
import "../shared/base.css";
import "./style.css";

export default function Kesar({ vm }) {
  const { menu, tab, go } = vm;
  const [service, setService] = useState(false);
  const hasBill = Boolean(vm.bill || vm.session.feed?.data?.bill);
  const [view, setView] = useState(hasBill ? "bill" : "orders");
  useEffect(() => {
    if (hasBill) setView("bill");
  }, [hasBill]);
  // Short-lived confirmation toast instead of a banner that pushes content down.
  useEffect(() => {
    if (!vm.notice) return;
    const t = setTimeout(vm.clearNotice, 4500);
    return () => clearTimeout(t);
  }, [vm.notice]);
  const showPayment = (next) => {
    setView(next);
    go("payment");
  };
  const nav = [
    ["menu", "Menu", "menu", tab === "home" || tab === "cart", () => go("home")],
    ["orders", "Orders", "order", tab === "payment" && view === "orders", () => showPayment("orders"), vm.session.pending],
    ["service", "Service", "service", service, () => setService(true)],
    ["bill", "Bill", "bill", tab === "payment" && view === "bill", () => showPayment("bill")],
  ];
  const waiter = (
    <button type="button" className="k-call" disabled={vm.waiterDisabled} onClick={vm.callWaiter}>
      <Icon name={vm.waiterDisabled ? "check" : "waiter"} size={22} />
      <span>{vm.waiterDisabled ? "Waiter on the way" : "Call waiter"}</span>
    </button>
  );
  return (
    <div className="custom-design kesar-app" data-design="CUSTOM_KESAR" data-tab={tab} style={brandStyle(menu.themeColor)}>
      <header className="k-head cd-screen-top">
        <div className="k-brand">
          <RestaurantImage
            path={menu.logoUrl}
            name={menu.restaurantName}
            fallback={<div className="k-logo"><Icon name="brand" size={44} strokeWidth={1.4} /></div>}
          />
          <div>
            <h1>{menu.restaurantName}</h1>
            <p><Icon name="pin" size={15} strokeWidth={2.2} /> {menu.tableName}</p>
          </div>
        </div>
        {waiter}
      </header>
      <nav className="k-nav cd-nav" aria-label="Customer navigation">
        {nav.map(([key, label, icon, on, act, dot]) => (
          <button type="button" key={key} aria-current={on ? "page" : undefined} onClick={act}>
            <Icon name={icon} size={25} strokeWidth={1.5} />
            <span>{label}</span>
            {dot && <i className="k-pip" aria-label="Order awaiting approval" />}
          </button>
        ))}
      </nav>
      <main className="k-main">
        <GuestStatus vm={{ ...vm, notice: "" }} />
        {tab === "home" ? <Home vm={vm} /> : tab === "cart" ? <Cart vm={vm} /> : <Payment vm={vm} view={view} onView={setView} />}
      </main>
      {vm.count > 0 && tab === "home" && (
        <button type="button" className="k-cartbar cd-fixed" onClick={() => go("cart")}>
          <Icon name="bag" size={24} />
          <span className="k-cart-sum">{vm.count} {vm.count === 1 ? "item" : "items"} · {price(vm.total, menu.currency)}</span>
          <span className="k-cart-go">View cart <Icon name="next" size={20} /></span>
        </button>
      )}
      {vm.notice && <div className="k-toast" role="status">{vm.notice}</div>}
      <Sheet open={service} onClose={() => setService(false)} title="Table service">
        <div className="cd-service k-service">
          <p>{menu.tableName} · we’ll bring it right over.</p>
          <button type="button" disabled={vm.waiterDisabled} onClick={() => { vm.callWaiter(); setService(false); }}>
            <Icon name="waiter" /> Call waiter
          </button>
          {vm.canRequestWater && (
            <button type="button" disabled={vm.waterDisabled} onClick={() => { vm.callWater(); setService(false); }}>
              <Icon name="water" /> Water
            </button>
          )}
        </div>
      </Sheet>
    </div>
  );
}
