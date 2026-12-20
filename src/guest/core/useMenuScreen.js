import { useState, useMemo } from "react";
import { menuItems, menuGroups } from "../themes/menuData.js";
import { useLocalPage } from "./useLocalPage.js";
export function useMenuScreen(menu) {
  const [search, changeSearch] = useState("");
  const [category, changeCategory] = useState("");
  const [diet, changeDiet] = useState("");
  const matched = useMemo(
    () => menuItems(menu.items, search, category, diet),
    [menu.items, search, category, diet],
  );
  const paged = useLocalPage(matched, 25);
  const groups = useMemo(
    () => menuGroups(menu.categories, paged.items),
    [menu.categories, paged.items],
  );
  const resetPage = (setter) => (value) => {
    setter(value);
    paged.setPage(0);
  };
  return {
    ...paged,
    search,
    category,
    diet,
    groups,
    setSearch: resetPage(changeSearch),
    setCategory: resetPage(changeCategory),
    setDiet: resetPage(changeDiet),
    reset: () => {
      changeSearch("");
      changeCategory("");
      changeDiet("");
      paged.setPage(0);
    },
  };
}
