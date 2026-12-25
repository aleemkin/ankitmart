import { beforeEach, describe, expect, test } from "vitest";

const rice = {
  productId: "p1",
  variantId: "v1",
  slug: "rice",
  name: "Rice",
  variantLabel: "1 kg",
  price: 12000,
  mrp: 15000,
  image: null,
};

describe("cart", () => {
  beforeEach(() => localStorage.clear());

  test("adds, changes and removes lines, and keeps them in the browser", async () => {
    const { cart } = await import("../../src/features/shop/cart/cart.ts");
    cart.clear();

    cart.add(rice);
    cart.add(rice, 2);
    cart.add({ ...rice, variantId: "v2", variantLabel: "5 kg" });
    expect(cart.items().map((i) => [i.variantId, i.qty])).toEqual([
      ["v1", 3],
      ["v2", 1],
    ]);

    cart.setQty("v1", 999);
    expect(cart.items()[0]?.qty).toBe(50);

    cart.setQty("v2", 0);
    expect(cart.items().map((i) => i.variantId)).toEqual(["v1"]);
    expect(JSON.parse(localStorage.getItem("am_cart") ?? "[]")).toHaveLength(1);
  });

  test("takes the API's new prices, and says when a price changed", async () => {
    const { cart } = await import("../../src/features/shop/cart/cart.ts");
    cart.clear();
    cart.add(rice, 2);
    const before = cart.items();

    expect(cart.updatePrices([{ variantId: "v1", price: 12000, mrp: 15000 }])).toBe(false);
    expect(cart.items()).toBe(before);

    expect(cart.updatePrices([{ variantId: "v1", price: 13000, mrp: 15000 }])).toBe(true);
    expect(cart.items()).toEqual([{ ...rice, price: 13000, qty: 2 }]);
  });

  test("a broken stored cart starts empty instead of crashing", async () => {
    const { storedValue } = await import("../../src/lib/stored.ts");
    localStorage.setItem("broken", "{not json");
    const store = storedValue<number[]>("broken", [], (v): v is number[] => Array.isArray(v));

    expect(store.get()).toEqual([]);
  });
});
