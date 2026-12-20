import { DishPhoto } from "../../../components/Media";
import React from "react";
import { money } from "../../../api";
import { useMenuScreen } from "../../core/useMenuScreen";
import { cartLines } from "../../core/cartModel";
import {
  Search,
  DietFilter,
  DietTag,
  Quantity,
  NoDishes,
  MenuPager,
} from "../shared/Parts";
import Icon from "./Icons";

export default function Home({ vm }) {
  const m = useMenuScreen(vm.menu);
  return (
    <>
      <div className="bistro-heading">
        <div>
          <h1>Discover our menu</h1>
          <p>Choose your dishes, order from your table.</p>
        </div>
        <span className="bistro-dish-count">{m.total} dishes</span>
      </div>
      <div className="bistro-filters">
        <Search model={m} Icon={Icon} />
        <DietFilter model={m} />
      </div>
      <div className="bistro-menu-layout">
        <div className="bistro-category-box">
          <h2>Categories</h2>
          <nav className="bistro-categories" aria-label="Menu categories">
            {[{ id: "", name: "All dishes" }, ...vm.menu.categories].map(
              (c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={m.category === c.id}
                  onClick={() => m.setCategory(c.id)}
                >
                  <span>{c.name}</span>
                  <Icon name="next" size={15} />
                </button>
              ),
            )}
          </nav>
        </div>
        <div className="bistro-menu-list">
          {m.groups.length === 0 ? (
            <NoDishes model={m} />
          ) : (
            m.groups.map((g) => (
              <section key={g.id} className="bistro-group">
                <h2>{g.name}</h2>
                {g.items.map((d) => (
                  <article className="bistro-dish" key={d.id}>
                    <DishPhoto item={d} />
                    <div className="bistro-dish-copy">
                      <DietTag dish={d} />
                      <h3>{d.name}</h3>
                      {d.description && <p>{d.description}</p>}
                    </div>
                    <div className="bistro-dish-action">
                      <strong>{money(d.price, vm.menu.currency)}</strong>
                      <Quantity vm={vm} dish={d} Icon={Icon} />
                    </div>
                  </article>
                ))}
              </section>
            ))
          )}
          <MenuPager model={m} />
        </div>
        <aside className="bistro-order-card">
          <h2>
            <Icon name="cart" size={23} /> Your cart
          </h2>
          {vm.count > 0 ? (
            <>
              <ul className="cd-lines">
                {cartLines(vm.menu, vm.cart).map((d) => (
                  <li key={d.id}>
                    <span>
                      {vm.cart[d.id]} × {d.name}
                    </span>
                    <b>{money(vm.cart[d.id] * d.price, vm.menu.currency)}</b>
                  </li>
                ))}
              </ul>
              <div className="bistro-total">
                <span>Subtotal</span>
                <strong>{money(vm.total, vm.menu.currency)}</strong>
              </div>
              <button className="bistro-primary" onClick={() => vm.go("cart")}>
                Review cart <Icon name="next" />
              </button>
            </>
          ) : (
            <p>Add a dish to start your order.</p>
          )}
        </aside>
      </div>
    </>
  );
}
