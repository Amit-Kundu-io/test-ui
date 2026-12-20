import test from "node:test";
import assert from "node:assert/strict";
import { saveBrand, readBrand } from "../src/components/brandStore.js";
test("restaurant logos stay separate and can be replaced or removed", () => {
  const data = new Map();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (k) => data.get(k),
      setItem: (k, v) => data.set(k, v),
      removeItem: (k) => data.delete(k),
    },
  });
  try {
    const menu = {
      restaurantName: "Café",
      logoUrl: "https://example.org/cafe.png",
    };
    saveBrand("a", menu);
    assert.equal(readBrand("a").logoUrl, menu.logoUrl);
    assert.equal(readBrand("b"), null);
    assert.equal(readBrand(undefined), null);
    saveBrand("a", { ...menu, logoUrl: "https://example.org/new.png" });
    assert.match(readBrand("a").logoUrl, /new.png$/);
    saveBrand("a", { logoUrl: null });
    assert.equal(readBrand("a"), null);
  } finally {
    delete globalThis.localStorage;
  }
});
test("private browsing with blocked storage falls back safely", () => {
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    get() {
      throw Error("blocked");
    },
  });
  try {
    saveBrand("a", { logoUrl: "x" });
    assert.equal(readBrand("a"), null);
  } finally {
    delete globalThis.localStorage;
  }
});
