import { RestaurantImage } from "../../components/Media";
import React from "react";
import { ThemeProvider, ThemeIcon } from "./icons";
import { money } from "../../api";
import "./customer.css";
import "../designs/shared/polish.css";

export default function ThemeShell({
  theme,
  menu,
  tab,
  go,
  count,
  total,
  session,
  bill,
  requests,
  notify,
  children,
}) {
  const tabs = [
    ["home", "Menu", "home"],
    ["cart", "Cart", "cart"],
    ["payment", session.pending ? "Orders" : "Payment", "payment"],
  ];
  const navigation = (
    <nav className="customer-nav bottom-nav" aria-label="Customer navigation">
      {tabs.map(([key, label, icon]) => (
        <button
          type="button"
          key={key}
          aria-current={tab === key ? "page" : undefined}
          className={tab === key ? "selected" : ""}
          onClick={() => go(key)}
        >
          <ThemeIcon name={icon} size={23} />
          <span>
            {label}
            {key === "cart" && count > 0 ? " (" + count + ")" : ""}
          </span>
        </button>
      ))}
    </nav>
  );
  const before = theme.navigation === "top" || theme.navigation === "rail";
  return (
    <ThemeProvider theme={theme}>
      <div
        className={
          "guest-app customer-app theme-" +
          theme.layout +
          " nav-" +
          theme.navigation +
          " hero-" +
          theme.hero +
          " type-" +
          theme.type
        }
        style={theme.style}
        data-restaurant={menu.restaurantId}
        data-theme={theme.id}
      >
        <header className="guest-header">
          <div className="mark grow">
            <ThemeIcon name="brand" size={28} />
            <RestaurantImage path={menu.logoUrl} name={menu.restaurantName} />
            <span>{menu.restaurantName}</span>
          </div>
          <span className="pill">{menu.tableName}</span>
        </header>
        {before && navigation}
        <main className="guest-main">
          <section
            className={
              "guest-hero" + (tab !== "home" ? " guest-hero-compact" : "")
            }
          >
            <div className="hero-title">
              {tab === "home" ? (
                <>
                  <h1>{menu.restaurantName}</h1>
                  <p>Order from your table.</p>
                </>
              ) : (
                <h1>
                  {tab === "cart"
                    ? "Review your cart"
                    : session.pending
                      ? "Your order"
                      : "Your visit"}
                </h1>
              )}
            </div>
            <div className="guest-service">
              <button
                type="button"
                className="service-primary"
                disabled={
                  session.busy || requests.some((x) => x.type === "CALL_WAITER")
                }
                onClick={() =>
                  session.callWaiter(() =>
                    notify(
                      "Waiter requested. Someone will be with you shortly.",
                    ),
                  )
                }
              >
                <ThemeIcon name="waiter" size={23} />
                Call waiter
              </button>
              {session.active && !bill && (
                <button
                  type="button"
                  className="service-secondary"
                  disabled={
                    session.busy ||
                    requests.some((x) => x.type === "WATER_BOTTLE")
                  }
                  onClick={() =>
                    session.send("requests", { type: "WATER_BOTTLE" }, () =>
                      notify("Water requested."),
                    )
                  }
                >
                  <ThemeIcon name="water" />
                  Water
                </button>
              )}
            </div>
          </section>
          {children}
        </main>
        {tab === "home" && count > 0 && (
          <div className="cart-float">
            <button type="button" onClick={() => go("cart")}>
              <ThemeIcon name="cart" />
              <span>
                {count} {count === 1 ? "item" : "items"} ·{" "}
                {money(total, menu.currency)}
              </span>
              <b>Review cart</b>
              <ThemeIcon name="next" size={18} />
            </button>
          </div>
        )}
        {!before && navigation}
      </div>
    </ThemeProvider>
  );
}
