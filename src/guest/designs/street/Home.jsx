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
      <div className="street-title">
        <h1>What's cooking?</h1>
        <Icon name="home" size={48} />
      </div>
      <div className="street-filter">
        <Search model={m} Icon={Icon} />
        <DietFilter model={m} />
      </div>
      <div
        className="street-category"
        role="group"
        aria-label="Menu categories"
      >
        {[{ id: "", name: "Full menu" }, ...vm.menu.categories].map((c) => (
          <button
            key={c.id}
            aria-pressed={m.category === c.id}
            onClick={() => m.setCategory(c.id)}
          >
            {c.name}
          </button>
        ))}
      </div>
      {m.groups.length === 0 ? (
        <NoDishes model={m} />
      ) : (
        m.groups.map((g) => (
          <section className="street-group" key={g.id}>
            <h2>{g.name}</h2>
            <div className="street-board">
              {g.items.map((d) => (
                <article className="street-ticket" key={d.id}>
                  <DishPhoto item={d} />
                  <div className="street-ticket-head">
                    <DietTag dish={d} />
                    <span>{money(d.price, vm.menu.currency)}</span>
                  </div>
                  <h3>{d.name}</h3>
                  {d.description && <p>{d.description}</p>}
                  <div className="street-ticket-action">
                    <Quantity vm={vm} dish={d} Icon={Icon} kind="ADD" />
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))
      )}
      <MenuPager model={m} />
    </>
  );
}
