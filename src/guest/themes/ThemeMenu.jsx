import { DishPhoto } from "../../components/Media";
import React from "react";
import { ThemeIcon, useCustomerTheme } from "./icons";
import { Quantity } from "../components/Quantity";
import { MenuPager } from "../designs/shared/Parts";
import { useMenuScreen } from "../core/useMenuScreen";
import { human, money } from "../../api";

function Dish({ dish, cart, adjust, disabled, currency }) {
  return (
    <article className="themed-dish">
      <DishPhoto item={dish} />
      <div className="dish-info">
        <span className={"dish-diet " + dish.diet}>
          <span aria-hidden="true" className="diet-dot" />
          {human(dish.diet)}
        </span>
        <h3>{dish.name}</h3>
        {dish.description && <p>{dish.description}</p>}
      </div>
      <div className="dish-actions">
        <b className="dish-price">{money(dish.price, currency)}</b>
        <Quantity
          dish={dish}
          qty={cart[dish.id] || 0}
          adjust={adjust}
          disabled={disabled}
        />
      </div>
    </article>
  );
}
function CategorySelector({ categories, category, setCategory }) {
  return (
    <nav className="theme-categories" aria-label="Menu categories">
      {[{ id: "", name: "All dishes" }, ...categories].map((c) => (
        <button
          type="button"
          key={c.id}
          aria-pressed={category === c.id}
          className={category === c.id ? "active" : "light"}
          onClick={() => setCategory(c.id)}
        >
          {c.name}
        </button>
      ))}
    </nav>
  );
}
export default function ThemeMenu({ menu, cart, adjust, disabled }) {
  const theme = useCustomerTheme();
  const {
    search,
    setSearch,
    category,
    setCategory,
    diet,
    setDiet,
    items,
    groups,
    reset,
    total,
    page,
    setPage,
    more,
  } = useMenuScreen(menu);
  const grouped = ["grouped", "columns", "board"].includes(theme.menuLayout);
  const controls = (
    <CategorySelector
      categories={menu.categories}
      category={category}
      setCategory={setCategory}
    />
  );
  const renderDish = (dish) => (
    <Dish
      key={dish.id}
      dish={dish}
      cart={cart}
      adjust={adjust}
      disabled={disabled}
      currency={menu.currency}
    />
  );
  return (
    <section
      className={"theme-menu menu-" + theme.menuLayout}
      aria-label="Restaurant menu"
    >
      <div className="theme-menu-heading">
        <div>
          <h2>Menu</h2>
          <p>
            {total} {total === 1 ? "dish" : "dishes"}
          </p>
        </div>
        <label className="theme-search">
          <ThemeIcon name="search" />
          <input
            type="search"
            aria-label="Search menu"
            placeholder="Search dishes"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <label className="theme-diet-filter">
          <span>Diet</span>
          <select
            aria-label="Filter by diet"
            value={diet}
            onChange={(e) => setDiet(e.target.value)}
          >
            <option value="">All</option>
            <option value="VEG">Vegetarian</option>
            <option value="NON_VEG">Non-veg</option>
            <option value="EGG">Egg</option>
          </select>
        </label>
      </div>
      <div className="theme-menu-body">
        {controls}
        <div className="theme-menu-results">
          {items.length === 0 ? (
            <article className="empty">
              <ThemeIcon name="menu" size={36} />
              <h3>No matching dishes</h3>
              <button
                type="button"
                className="light"
                onClick={() => {
                  reset();
                }}
              >
                Clear filters
              </button>
            </article>
          ) : grouped ? (
            <div className="theme-groups">
              {groups.map((g) => (
                <section key={g.id} className="theme-group">
                  <h3>{g.name}</h3>
                  <div className="theme-dishes">{g.items.map(renderDish)}</div>
                </section>
              ))}
            </div>
          ) : (
            <div className="theme-dishes">{items.map(renderDish)}</div>
          )}
          <MenuPager model={{ page, setPage, more }} />
        </div>
      </div>
    </section>
  );
}
