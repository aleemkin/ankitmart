import { describe, expect, test } from "vitest";
import { Category, type CategoryDoc } from "../src/modules/categories/category.model.ts";
import { Product } from "../src/modules/products/product.model.ts";
import { api, bearer, loginAdmin, PINCODE, seedShop, stockOf } from "./helpers.ts";

/** A seeded shop, and requests as its admin. */
async function shopAndAdmin() {
  const shop = await seedShop();
  const { token } = await loginAdmin();
  const send = (method: "post" | "put" | "patch", path: string, body: object) =>
    api()[method](path).set(bearer(token)).send(body);
  const tea = {
    name: "Tea",
    categoryId: String(shop.category._id),
    pincodes: [PINCODE],
    variants: [{ label: "250 g", mrp: 10000, price: 9000, stock: 4 }] as object[],
  };
  return {
    shop,
    tea,
    add: (body: object) => send("post", "/admin/products", { ...tea, ...body }),
    save: (id: string, body: object) => send("put", `/admin/products/${id}`, { ...tea, ...body }),
    open: async (id: string) =>
      (await api().get(`/admin/products/${id}`).set(bearer(token))).body as {
        revision: number;
        variants: { id: string; label: string; mrp: number; price: number }[];
      },
    adjust: (body: object) =>
      send(
        "post",
        `/admin/products/${shop.rice._id}/variants/${shop.rice.variants[0]?._id}/stock`,
        body,
      ),
    send,
  };
}

describe("search", () => {
  const find = async (q: string) => {
    const res = await api().get(`/products?pincode=${PINCODE}&q=${encodeURIComponent(q)}`);
    return (res.body.items as { name: string }[]).map((p) => p.name);
  };

  async function groceries() {
    const { shop } = await shopAndAdmin();
    const [oils, fruits, off] = await Category.create([
      { name: "Oils & Masalas", slug: "oils" },
      { name: "Fruits & Vegetables", slug: "fruits" },
      { name: "Toys", slug: "toys", isActive: false },
    ]);
    const add = (name: string, category: CategoryDoc | undefined, ...labels: string[]) =>
      Product.create({
        name,
        slug: name.toLowerCase().replaceAll(" ", "-"),
        categoryId: category?._id,
        pincodes: [PINCODE],
        variants: labels.map((label) => ({ label, mrp: 100, price: 100, stock: 1 })),
      });
    await add("Sunflower Oil", oils, "1 L");
    await add("Turmeric", oils, "500 g");
    await add("Bananas", fruits, "6 pcs");
    await add("Toned Milk", shop.category, "500 ml", "1 L");
    await add("Ball", off, "1 pc");
    return shop;
  }

  test("the words can be in any order, and in the name or the size", async () => {
    await groceries();
    expect(await find("rice basmati")).toEqual(["Basmati Rice"]);
    expect(await find("oil sunflower")).toEqual(["Sunflower Oil"]);
    expect(await find("milk 500 ml")).toEqual(["Toned Milk"]);
    expect(await find("milk 500ml")).toEqual(["Toned Milk"]);
    expect(await find("milk tea")).toEqual([]);
  });

  test("a size alone, or one that is switched off, finds nothing", async () => {
    const shop = await groceries();
    expect(await find("500 g")).toEqual([]);
    expect(await find("rice 5 kg")).toEqual(["Basmati Rice"]);
    await Product.updateOne({ _id: shop.rice._id }, { $set: { "variants.1.isActive": false } });
    expect(await find("rice 5 kg")).toEqual([]);
  });

  test("a category's name helps only when no product has such a name", async () => {
    await groceries();
    expect(await find("fruits")).toEqual(["Bananas"]);
    expect(await find("vegetables 6 pcs")).toEqual(["Bananas"]);
    // Not the turmeric, which is in Oils & Masalas too.
    expect(await find("oil")).toEqual(["Sunflower Oil"]);
    expect(await find("toys")).toEqual([]);
  });
});

describe("the same thing twice", () => {
  test("a product can't get the name of another one", async () => {
    const { shop, add, save, open } = await shopAndAdmin();
    const again = await add({ name: " basmati  RICE" });
    expect(again.status).toBe(400);
    expect(again.body.error.issues).toEqual([
      { path: "name", message: "You already have a product with this name." },
    ]);

    await Product.updateOne({ _id: shop.rice._id }, { $set: { isActive: false } });
    expect((await add({ name: "Basmati Rice" })).body.error.issues[0].message).toBe(
      "You already have a product with this name. It's hidden.",
    );

    const { id } = (await add({})).body;
    const { variants } = await open(id);
    expect((await save(id, { variants, name: "Salt" })).body.error.issues[0].path).toBe("name");
    expect((await save(id, { variants, name: "TEA" })).body.name).toBe("TEA");
  });

  test("a product can't get the same size twice", async () => {
    const { add, save, open } = await shopAndAdmin();
    const size = (label: string) => ({ label, mrp: 100, price: 100 });
    const twice = await add({ variants: [size("250 g"), size("250 G ")] });
    expect(twice.body.error.issues).toContainEqual({
      path: "variants.1.label",
      message: "This product already has this size",
    });

    const { id } = (await add({ variants: [size("250 g"), size("500 g")] })).body;
    const [small, big] = (await open(id)).variants;
    // Compared with a saved size the form doesn't mention, too.
    const again = await save(id, { variants: [{ ...small }, size("500 g")] });
    expect(again.body.error.issues[0].path).toBe("variants.1.label");
    const renamed = await save(id, { variants: [{ ...small, label: "500 g" }, { ...big }] });
    expect(renamed.body.error.issues[0].path).toBe("variants.0.label");

    // Saved before this rule: the prices can still be changed.
    await Product.updateOne({ _id: id }, { $set: { "variants.1.label": "250 g" } });
    const same = [small, big].map((v) => ({ ...v, label: "250 g", price: 90 }));
    expect((await save(id, { variants: same })).status).toBe(200);
  });

  test("a link name that is taken is an error on its box", async () => {
    const { add } = await shopAndAdmin();
    const taken = await add({ slug: "salt" });
    expect(taken.status).toBe(400);
    expect(taken.body.error.issues).toEqual([
      { path: "slug", message: "This link name is already used by another product" },
    ]);
  });
});

describe("two devices", () => {
  test("a form opened before the product was changed doesn't undo the change", async () => {
    const { add, save, open, adjust, shop } = await shopAndAdmin();
    const { id, revision } = (await add({})).body;
    expect(revision).toBe(0);
    const [size] = (await open(id)).variants;
    const form = { variants: [size], revision };

    expect((await save(id, { ...form, isActive: false })).body.revision).toBe(1);
    const late = await save(id, { ...form, description: "Assam" });
    expect(late.status).toBe(409);
    expect(late.body.error.message).toBe(
      "This product has changed since you opened this page. Reload to see it, then make your change again.",
    );
    expect(await open(id)).toMatchObject({ isActive: false, description: "", revision: 1 });
    // Without a revision, as from an older website, it's saved as before.
    expect((await save(id, { variants: [size] })).body).toMatchObject({ revision: 2 });

    // A change of stock isn't a change of the form. A product from before has no number: 0.
    await Product.collection.updateMany({ _id: shop.rice._id }, { $unset: { revision: "" } });
    await adjust({ change: 1 });
    expect((await open(String(shop.rice._id))).revision).toBe(0);
  });

  test("a pincode added to every product isn't removed by a form that was open", async () => {
    const { shop, save, open, send } = await shopAndAdmin();
    const id = String(shop.salt._id);
    const { revision } = await open(id);
    const pincode = { code: "400005", area: "Colaba", addToAllProducts: true };
    expect((await send("post", "/admin/pincodes", pincode)).status).toBe(201);
    expect((await save(id, { name: "Salt", revision })).status).toBe(409);
    expect((await Product.findById(id).lean())?.pincodes).toContain("400005");
  });

  test("adding stock again after a lost answer is refused", async () => {
    const { shop, adjust } = await shopAndAdmin();
    expect((await adjust({ change: 10, expectedStock: 10 })).body).toEqual({ stock: 20 });
    const again = await adjust({ change: 10, expectedStock: 10 });
    expect(again.status).toBe(409);
    expect(again.body.error.message).toBe("The stock is 20 now, not 10. Check it and try again.");
    expect((await adjust({ setToZero: true, expectedStock: 10 })).status).toBe(409);
    expect(await stockOf(shop.rice._id)).toBe(20);
    expect((await adjust({ change: -30, expectedStock: 20 })).body.error.message).toBe(
      "Only 20 in stock, so you can't remove that many",
    );
  });
});

describe("limits", () => {
  test("a size holds at most 10,000 units, but more than that can be removed", async () => {
    const { shop, add, adjust } = await shopAndAdmin();
    const barcode = await adjust({ change: 8901234567920 });
    expect(barcode.body.error.issues[0].message).toBe("Enter at most 10,000 units");
    const tooMany = await adjust({ change: 9991 });
    expect(tooMany.status).toBe(409);
    expect(tooMany.body.error.message).toBe("A size can have at most 10,000 in stock");
    expect((await adjust({ change: 9990 })).body).toEqual({ stock: 10000 });

    await Product.updateOne({ _id: shop.rice._id }, { $set: { "variants.0.stock": 50000 } });
    expect((await adjust({ change: -45000 })).body).toEqual({ stock: 5000 });

    const size = { label: "250 g", mrp: 10000, price: 9000, stock: 10001 };
    expect((await add({ variants: [size] })).body.error.issues[0].path).toBe("variants.0.stock");
  });

  test("a price is at most ₹1,00,000, and a fee at most ₹10,000", async () => {
    const { add, send } = await shopAndAdmin();
    const price = (paise: number) =>
      add({ variants: [{ label: "250 g", mrp: paise, price: paise }] });
    const dear = await price(100_000_01);
    expect(dear.body.error.issues).toEqual([
      { path: "variants.0.mrp", message: "Enter an MRP up to ₹1,00,000" },
      { path: "variants.0.price", message: "Enter a price up to ₹1,00,000" },
    ]);
    expect((await price(100_000_00)).status).toBe(201);

    for (const field of ["minOrderValue", "deliveryFee", "expressFee"]) {
      const saved = await send("patch", "/admin/settings", { [field]: 10_000_01 });
      expect(saved.body.error.issues).toEqual([
        { path: field, message: "Enter an amount up to ₹10,000" },
      ]);
    }
    expect((await send("patch", "/admin/settings", { deliveryFee: 10_000_00 })).status).toBe(200);
  });
});
