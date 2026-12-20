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
    <div className="royal-folio">
      <div className="royal-folio-head">
        <Icon name="menu" size={32} />
        <h2>The dining menu</h2>
        <p>Choose a course and make your selection.</p>
      </div>
      <div className="royal-filters">
        <Search model={m} Icon={Icon} />
        <DietFilter model={m} />
        <label>
          Course
          <select
            value={m.category}
            onChange={(e) => m.setCategory(e.target.value)}
          >
            <option value="">All courses</option>
            {vm.menu.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      {m.groups.length === 0 ? (
        <NoDishes model={m} />
      ) : (
        m.groups.map((g) => (
          <section className="royal-course" key={g.id}>
            <h3>{g.name}</h3>
            <div className="royal-course-items">
              {g.items.map((d) => (
                <article className="royal-dish" key={d.id}>
                  <DishPhoto item={d} />
                  <div className="royal-dish-top">
                    <h4>{d.name}</h4>
                    <span aria-hidden="true" className="royal-leader" />
                    <b>{money(d.price, vm.menu.currency)}</b>
                  </div>
                  <div className="royal-dish-bottom">
                    <div>
                      {d.description && <p>{d.description}</p>}
                      <DietTag dish={d} />
                    </div>
                    <Quantity vm={vm} dish={d} Icon={Icon} kind="Select" />
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))
      )}
      <MenuPager model={m} />
    </div>
  );
}
