import { ImageUpload, DishPhoto } from "../components/Media";
import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { cache, useAction, money } from "../api";
import {
  Pager,
  QueryState,
  usePagedQuery,
  useBackFromEmpty,
} from "../components/Paging";

function CategoryForm({ category, save, categories }) {
  const { busy, error, run } = useAction();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        run(() =>
          save(
            "categories" + (category ? "/" + category.id : ""),
            {
              name: f.get("name"),
              sortOrder: Number(f.get("sortOrder")),
              active: f.has("active"),
            },
            category ? "PUT" : "POST",
          ),
        );
      }}
    >
      <label>
        Name
        <input
          name="name"
          required
          maxLength={80}
          defaultValue={category?.name}
        />
      </label>
      <label>
        Display order
        <input
          name="sortOrder"
          type="number"
          min="0"
          required
          defaultValue={category?.sortOrder ?? categories.length}
        />
      </label>
      <label className="check-row">
        <input
          type="checkbox"
          name="active"
          defaultChecked={category?.active ?? true}
        />
        Visible on menu
      </label>
      <button disabled={busy}>
        {busy ? "Saving…" : category ? "Save category" : "Add category"}
      </button>
      <p role="alert">{error}</p>
    </form>
  );
}
function DishForm({ item, categories, save, call }) {
  const [imageUrl, setImage] = useState(item?.imageUrl || "");
  const [uploading, setUploading] = useState(false);
  const { busy, error, run } = useAction();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (uploading) return;
        const form = e.currentTarget,
          f = new FormData(form);
        run(async () => {
          await save(
            "items" + (item ? "/" + item.id : ""),
            {
              name: f.get("name"),
              description: f.get("description"),
              imageUrl: imageUrl.trim(),
              categoryId: f.get("categoryId"),
              diet: f.get("diet"),
              price: Number(f.get("price")),
              available: f.has("available"),
            },
            item ? "PUT" : "POST",
          );
          if (!item) {
            form.reset();
            setImage("");
          }
        });
      }}
    >
      <label>
        Dish name
        <input name="name" required maxLength={120} defaultValue={item?.name} />
      </label>
      <label>
        Category
        <select
          name="categoryId"
          required
          defaultValue={item?.categoryId || ""}
        >
          <option value="">Choose category</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Description
        <textarea
          maxLength={500}
          name="description"
          defaultValue={item?.description || ""}
        />
      </label>
      <div className="form-grid">
        <label>
          Diet
          <select name="diet" defaultValue={item?.diet || "VEG"}>
            {["VEG", "NON_VEG", "VEGAN", "EGG"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Price
          <input
            name="price"
            type="number"
            required
            min=".01"
            step=".01"
            defaultValue={item?.price}
          />
        </label>
      </div>
      <label className="check-row">
        <input
          name="available"
          type="checkbox"
          defaultChecked={item?.available ?? true}
        />
        Available for ordering
      </label>
      <ImageUpload
        call={call}
        kind="DISH"
        imageUrl={imageUrl}
        onSaved={setImage}
        onBusy={setUploading}
      />
      <button disabled={busy || uploading}>
        {busy ? "Saving…" : item ? "Save dish" : "Add dish"}
      </button>
      <p role="alert">{error}</p>
    </form>
  );
}
export default function Catalog({ call, tenant }) {
  const [page, setPage] = useState(0),
    [categoryPage, setCategoryPage] = useState(0);
  const [input, setInput] = useState(""),
    [search, setSearch] = useState("");
  const [saved, setSaved] = useState(null);
  const categoryKey = ["catalog", tenant, "category-options"];
  const lookup = useQuery({
    queryKey: categoryKey,
    queryFn: () => call("/staff/menu/categories"),
  });
  const categories = lookup.data || [];
  // The category picker already has every category. Reuse it for this paged list.
  const cq = {
    ...lookup,
    data: {
      items: categories.slice(categoryPage * 25, (categoryPage + 1) * 25),
      hasNext: categories.length > (categoryPage + 1) * 25,
    },
  };
  const q = usePagedQuery(
    ["catalog", tenant, "items"],
    call,
    "/staff/menu/items/page",
    page,
    { search },
  );
  const items = q.data?.items || [],
    categoryRows = cq.data?.items || [];
  useBackFromEmpty(q, page, setPage, items);
  useBackFromEmpty(cq, categoryPage, setCategoryPage, categoryRows);
  async function save(path, data, method) {
    const result = await call("/staff/menu/" + path, method, data);
    if (path.startsWith("items")) {
      setSaved(result);
      if (method === "POST") {
        setInput(result.name);
        setSearch(result.name);
        setPage(0);
      }
      cache.invalidateQueries({ queryKey: ["menu"] });
      await cache.invalidateQueries(
        {
          queryKey: ["catalog", tenant, "items"],
          refetchType:
            method === "POST" && (page !== 0 || search !== result.name)
              ? "none"
              : "active",
        },
        { cancelRefetch: false },
      );
    } else {
      await cache.invalidateQueries(
        { queryKey: categoryKey },
        { cancelRefetch: false },
      );
      cache.invalidateQueries({ queryKey: ["menu"] });
    }
  }
  const shown =
    saved &&
    !items.some((x) => x.id === saved.id) &&
    saved.name.toLowerCase().includes(search.toLowerCase()) &&
    page === 0 &&
    q.isSuccess
      ? [saved, ...items]
      : items;
  function changeSearch(value) {
    setSaved(null);
    setSearch(value.trim());
    setPage(0);
  }
  return (
    <section>
      <h2>Menu management</h2>
      <div className="settings-grid">
        <article>
          <h3>Categories</h3>
          <details>
            <summary>Add category</summary>
            <CategoryForm categories={categories} save={save} />
          </details>
          <QueryState query={cq} label="Loading categories…" rows={1}>
            {categoryRows.map((c) => (
              <details className="line" key={c.id}>
                <summary>
                  {c.name} · {c.active ? "Active" : "Hidden"}
                </summary>
                <CategoryForm
                  category={c}
                  categories={categories}
                  save={save}
                />
              </details>
            ))}
            {!categoryRows.length && <p>No categories yet.</p>}
            <Pager
              page={categoryPage}
              setPage={setCategoryPage}
              more={cq.data?.hasNext}
              busy={cq.isFetching}
            />
          </QueryState>
        </article>
        <article>
          <h3>Add a dish</h3>
          <QueryState query={lookup} label="Loading category choices…" rows={1}>
            {categories.length ? (
              <DishForm call={call} categories={categories} save={save} />
            ) : (
              <p>Add a category before adding dishes.</p>
            )}
          </QueryState>
        </article>
      </div>
      {saved && (
        <div className="catalog-success" role="status">
          Saved “{saved.name}”.{" "}
          {saved.available
            ? "Available for ordering if its category is active."
            : "Marked sold out."}
        </div>
      )}
      <form
        className="catalog-search"
        onSubmit={(e) => {
          e.preventDefault();
          changeSearch(input);
        }}
      >
        <label>
          Find a dish
          <input
            placeholder="Search all dishes"
            maxLength={120}
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
        </label>
        <button type="submit">Search</button>
        {search && (
          <button
            type="button"
            className="light"
            onClick={() => {
              setInput("");
              changeSearch("");
            }}
          >
            Clear
          </button>
        )}
      </form>
      <QueryState query={q} label="Loading dishes…">
        {!shown.length && (
          <article className="empty">No matching dishes.</article>
        )}
        <div className="cards">
          {shown.map((item) => (
            <article key={item.id}>
              <div className="row">
                <h3 className="grow">{item.name}</h3>
                <span className="pill">
                  {item.available ? "Available" : "Sold out"}
                </span>
              </div>
              <p>
                {categories.find((c) => c.id === item.categoryId)?.name ||
                  "Category"}{" "}
                · {item.diet}
              </p>
              <p>{item.description}</p>
              <b>{item.price}</b>
              <DishPhoto item={item} />
              <details>
                <summary>Edit dish</summary>
                <DishForm
                  call={call}
                  key={JSON.stringify(item)}
                  item={item}
                  categories={categories}
                  save={save}
                />
              </details>
            </article>
          ))}
        </div>
        <Pager
          page={page}
          setPage={setPage}
          more={q.data?.hasNext}
          busy={q.isFetching}
          count={items.length}
        />
      </QueryState>
    </section>
  );
}
