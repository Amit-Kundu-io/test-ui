import { DishPhoto } from "../../../components/Media";
import React from "react";
import { money } from "../../../api";
import { useMenuScreen } from "../../core/useMenuScreen";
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
      <section className="cafe-welcome">
        <div>
          <h1>
            Make yourself
            <br />
            at home.
          </h1>
          <p>Find something you love, then order right from your table.</p>
        </div>
        <div className="cafe-welcome-mark" aria-hidden="true">
          <Icon name="brand" size={86} />
        </div>
      </section>
      <div className="cafe-filters">
        <Search model={m} Icon={Icon} />
        <DietFilter model={m} />
      </div>
      <div
        className="cafe-categories"
        role="group"
        aria-label="Menu categories"
      >
        {[{ id: "", name: "Everything" }, ...vm.menu.categories].map((c) => (
          <button
            key={c.id}
            aria-pressed={m.category === c.id}
            onClick={() => m.setCategory(c.id)}
          >
            {c.name}
          </button>
        ))}
      </div>
      <div className="cafe-list-title">
        <h2>From the menu</h2>
        <small>{m.total} dishes</small>
      </div>
      {m.items.length === 0 ? (
        <NoDishes model={m} />
      ) : (
        <div className="cafe-dishes">
          {m.items.map((d) => (
            <article className="cafe-dish" key={d.id}>
              <DishPhoto item={d} />
              <div className="cafe-dish-info">
                <DietTag dish={d} />
                <h3>{d.name}</h3>
                {d.description && <p>{d.description}</p>}
                <b>{money(d.price, vm.menu.currency)}</b>
              </div>
              <Quantity vm={vm} dish={d} Icon={Icon} />
            </article>
          ))}
        </div>
      )}
      <MenuPager model={m} />
    </>
  );
}
