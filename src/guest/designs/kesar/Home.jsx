import React, { useEffect, useMemo, useRef, useState } from "react";
import { mediaUrl } from "../../../api";
import { useMenuScreen } from "../../core/useMenuScreen";
import { MenuPager } from "../shared/Parts";
import Icon from "./Icons";
import Sheet from "./Sheet";
import { DietMark, Photo, Stepper } from "./parts";
import { chefPick, price, railCategories } from "./format";

function Hero({ vm, dish }) {
  const [failed, setFailed] = useState(false);
  const url = mediaUrl(dish.imageUrl);
  return (
    <section className="k-hero" aria-label="Chef's pick">
      {url && !failed && (
        <img
          src={url}
          alt=""
          width="480"
          height="360"
          decoding="async"
          fetchPriority="high"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      )}
      <div className="k-hero-copy">
        <span className="k-eyebrow">Chef’s pick</span>
        <h2>{dish.name}</h2>
        <div className="k-hero-buy">
          <b>{price(dish.price, vm.menu.currency)}</b>
          <Stepper vm={vm} dish={dish} size="round" />
        </div>
      </div>
    </section>
  );
}
function Rail({ rail, active, onPick }) {
  const box = useRef(null);
  useEffect(() => {
    box.current
      ?.querySelector('[aria-pressed="true"]')
      ?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [active]);
  return (
    <div className="k-rail" role="group" aria-label="Categories" ref={box}>
      {rail.map((c) => (
        <button
          type="button"
          key={c.id || "all"}
          aria-pressed={active === c.id}
          onClick={() => onPick(c.id)}
        >
          <span className="k-thumb">
            {c.image && mediaUrl(c.image.imageUrl) ? (
              <img src={mediaUrl(c.image.imageUrl)} alt="" width="64" height="64" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
            ) : (
              <Icon name="menu" size={24} />
            )}
          </span>
          <span className="k-cat-name">{c.name}</span>
        </button>
      ))}
    </div>
  );
}
function Card({ vm, dish }) {
  const n = vm.cart[dish.id] || 0;
  return (
    <article className="k-card" data-incart={n > 0 || undefined}>
      <Photo item={dish} />
      <div className="k-card-body">
        <h4>
          <DietMark diet={dish.diet} />
          <span>{dish.name}</span>
        </h4>
        {dish.description && <p>{dish.description}</p>}
        <div className="k-card-foot">
          <b>{price(dish.price, vm.menu.currency)}</b>
          <Stepper vm={vm} dish={dish} />
        </div>
      </div>
    </article>
  );
}
export default function Home({ vm }) {
  const m = useMenuScreen(vm.menu);
  const [filters, setFilters] = useState(false);
  const rail = useMemo(() => railCategories(vm.menu), [vm.menu]);
  const pick = useMemo(() => chefPick(vm.menu.items), [vm.menu.items]);
  const filtering = Boolean(m.search.trim() || m.category || m.diet);
  const total = m.groups.reduce((n, g) => n + g.items.length, 0);
  const catName = vm.menu.categories.find((c) => c.id === m.category)?.name;
  const heading = m.search.trim() ? "Search results" : catName || "Our menu";
  return (
    <div className="k-home">
      <div className="k-searchbar">
        <label className="k-search">
          <Icon name="search" />
          <input
            type="search"
            aria-label="Search menu"
            placeholder="Search the menu"
            enterKeyHint="search"
            value={m.search}
            onChange={(e) => m.setSearch(e.target.value)}
          />
        </label>
        <button
          type="button"
          className="k-filter"
          aria-label={m.diet ? "Filters, 1 active" : "Filters"}
          aria-haspopup="dialog"
          data-active={Boolean(m.diet) || undefined}
          onClick={() => setFilters(true)}
        >
          <Icon name="filter" />
        </button>
      </div>
      {!filtering && pick && <Hero vm={vm} dish={pick} />}
      <Rail rail={rail} active={m.category} onPick={m.setCategory} />
      <div className="k-toolbar">
        <h2>{heading}</h2>
        <label className="k-switch">
          <span>Veg only</span>
          <input
            type="checkbox"
            role="switch"
            checked={m.diet === "VEG"}
            onChange={(e) => m.setDiet(e.target.checked ? "VEG" : "")}
          />
          <i aria-hidden="true" />
        </label>
      </div>
      {vm.blocked && !vm.bill && (
        <p className="k-hint" role="status">
          Ordering is paused until staff approve your current order.
        </p>
      )}
      {m.groups.length === 0 ? (
        <div className="k-empty">
          <Icon name="search" size={34} />
          <h3>Nothing matches</h3>
          <p>Try another word, category or diet.</p>
          <button type="button" onClick={m.reset}>Clear filters</button>
        </div>
      ) : (
        m.groups.map((g) => (
          <section className="k-group" key={g.id} aria-label={g.name}>
            {!m.category && <h3>{g.name}</h3>}
            <div className="k-grid">
              {g.items.map((d) => (
                <Card key={d.id} vm={vm} dish={d} />
              ))}
            </div>
          </section>
        ))
      )}
      <MenuPager model={m} />
      <Sheet open={filters} onClose={() => setFilters(false)} title="Filter dishes">
        <div className="k-chips" role="radiogroup" aria-label="Diet">
          {[["", "All dishes"], ["VEG", "Vegetarian"], ["NON_VEG", "Non-veg"], ["EGG", "Egg"]].map(([v, l]) => (
            <button
              type="button"
              key={v}
              role="radio"
              aria-checked={m.diet === v}
              onClick={() => m.setDiet(v)}
            >
              {l}
            </button>
          ))}
        </div>
        <div className="k-sheet-actions">
          <button type="button" className="k-ghost" onClick={m.reset}>Clear all</button>
          <button type="button" onClick={() => setFilters(false)}>
            Show {total} {total === 1 ? "dish" : "dishes"}
          </button>
        </div>
      </Sheet>
    </div>
  );
}
