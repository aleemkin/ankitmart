import sharp from "sharp";
import { describe, expect, test } from "vitest";
import { Pincode } from "../src/modules/pincodes/pincode.model.ts";
import { Product } from "../src/modules/products/product.model.ts";
import {
  addAddress,
  api,
  bearer,
  loginAdmin,
  loginUser,
  OTHER_PINCODE,
  orderBody,
  PINCODE,
  seedShop,
  stockOf,
} from "./helpers.ts";

const names = (body: { items: { name: string }[] }) => body.items.map((p) => p.name);

describe("browsing", () => {
  test("without a pincode, every product of an active pincode is listed", async () => {
    await seedShop();
    const res = await api().get("/products");

    expect(res.status).toBe(200);
    expect(names(res.body)).toEqual(["Basmati Rice", "Salt", "Sugar"]);
  });

  test("with a pincode, only the products sold there are listed", async () => {
    await seedShop();

    expect(names((await api().get(`/products?pincode=${PINCODE}`)).body)).toEqual([
      "Basmati Rice",
      "Salt",
    ]);
    expect(names((await api().get(`/products?pincode=${OTHER_PINCODE}`)).body)).toEqual([
      "Salt",
      "Sugar",
    ]);
  });

  test("a pincode the shop doesn't deliver to, or stopped delivering to, has no products", async () => {
    await seedShop();
    await Pincode.updateOne({ code: OTHER_PINCODE }, { $set: { isActive: false } });

    expect(names((await api().get("/products?pincode=110001")).body)).toEqual([]);
    expect(names((await api().get(`/products?pincode=${OTHER_PINCODE}`)).body)).toEqual([]);
    expect((await api().get(`/products/salt?pincode=${OTHER_PINCODE}`)).status).toBe(404);
    expect((await api().get(`/products/salt?pincode=${PINCODE}`)).body.name).toBe("Salt");
  });

  test("switched-off products, sizes and pincodes are hidden", async () => {
    const shop = await seedShop();
    await Product.updateOne({ _id: shop.salt._id }, { $set: { isActive: false } });
    await Product.updateOne({ _id: shop.rice._id }, { $set: { "variants.1.isActive": false } });
    await Pincode.updateOne({ code: OTHER_PINCODE }, { $set: { isActive: false } });

    const res = await api().get("/products");

    expect(names(res.body)).toEqual(["Basmati Rice"]);
    expect(res.body.items[0].variants.map((v: { label: string }) => v.label)).toEqual(["1 kg"]);
  });

  test("search and category filters", async () => {
    await seedShop();

    expect(names((await api().get("/products?q=sal")).body)).toEqual(["Salt"]);
    expect(names((await api().get("/products?q=(")).body)).toEqual([]);
    expect((await api().get("/products?category=staples")).body.total).toBe(3);
    expect((await api().get("/products?category=none")).body.total).toBe(0);
  });

  test("pincode check", async () => {
    await seedShop();

    expect((await api().get(`/pincodes/check/${PINCODE}`)).body).toEqual({
      code: PINCODE,
      serviceable: true,
      area: "Fort",
    });
    expect((await api().get("/pincodes/check/110001")).body.serviceable).toBe(false);
    // The list of served areas, for picking a location by name.
    const areas = (await api().get("/pincodes")).body.items as { code: string }[];
    expect(areas.map((a) => a.code)).toContain(PINCODE);
    expect((await api().get("/pincodes/check/12")).status).toBe(400);
  });
});

describe("stock", () => {
  test("the admin adds and removes stock, never below zero", async () => {
    const shop = await seedShop();
    const admin = await loginAdmin();
    const variantId = String(shop.rice.variants[0]?._id);
    const adjust = (body: object) =>
      api()
        .post(`/admin/products/${shop.rice._id}/variants/${variantId}/stock`)
        .set(bearer(admin.token))
        .send(body);

    expect((await adjust({ change: 5 })).body).toEqual({ stock: 15 });
    expect((await adjust({ change: -3 })).body).toEqual({ stock: 12 });
    const tooMany = await adjust({ change: -13 });
    expect(tooMany.status).toBe(409);
    expect(tooMany.body.error.message).toBe("Only 12 in stock, so you can't remove that many");
    expect((await adjust({ setToZero: true })).body).toEqual({ stock: 0 });
    expect((await adjust({})).status).toBe(400);
  });

  test("ordered units are already out of stock, so they can't be removed", async () => {
    const shop = await seedShop();
    const admin = await loginAdmin();
    const user = await loginUser();
    const addressId = await addAddress(user.token);
    await api()
      .post("/orders")
      .set(bearer(user.token))
      .send(orderBody(addressId, String(shop.slot._id), [shop.rice1kg(4)]));

    const res = await api()
      .post(`/admin/products/${shop.rice._id}/variants/${shop.rice.variants[0]?._id}/stock`)
      .set(bearer(admin.token))
      .send({ change: -10 });

    expect(res.status).toBe(409);
    expect(await stockOf(shop.rice._id)).toBe(6);
  });

  test("saving the product form never changes stock", async () => {
    const shop = await seedShop();
    const admin = await loginAdmin();
    const [oneKg, fiveKg] = shop.rice.variants;

    const res = await api()
      .put(`/admin/products/${shop.rice._id}`)
      .set(bearer(admin.token))
      .send({
        name: "Basmati Rice Premium",
        categoryId: String(shop.category._id),
        pincodes: [PINCODE],
        variants: [
          { id: String(oneKg?._id), label: "1 kg", mrp: 16000, price: 13000, stock: 999 },
          { id: String(fiveKg?._id), label: "5 kg", mrp: 70000, price: 60000, isActive: false },
          { label: "10 kg", mrp: 130000, price: 115000, stock: 3 },
        ],
      });

    expect(res.status).toBe(200);
    expect(
      res.body.variants.map((v: { label: string; price: number; stock: number }) => [
        v.label,
        v.price,
        v.stock,
      ]),
    ).toEqual([
      ["1 kg", 13000, 10],
      ["5 kg", 60000, 1],
      ["10 kg", 115000, 3],
    ]);
    expect(res.body.variants[1].isActive).toBe(false);
    expect(res.body.slug).toBe("basmati-rice");
  });

  test("a price above the MRP is refused", async () => {
    const shop = await seedShop();
    const admin = await loginAdmin();

    const res = await api()
      .post("/admin/products")
      .set(bearer(admin.token))
      .send({
        name: "Tea",
        categoryId: String(shop.category._id),
        pincodes: [PINCODE],
        variants: [{ label: "250 g", mrp: 10000, price: 12000 }],
      });

    expect(res.status).toBe(400);
    expect(res.body.error.issues).toEqual([
      { path: "variants.0.price", message: "The price can't be more than the MRP" },
    ]);
  });

  test("a size can't be free", async () => {
    const shop = await seedShop();
    const admin = await loginAdmin();

    const res = await api()
      .post("/admin/products")
      .set(bearer(admin.token))
      .send({
        name: "Tea",
        categoryId: String(shop.category._id),
        pincodes: [PINCODE],
        variants: [{ label: "250 g", mrp: 10000, price: 0 }],
      });

    expect(res.status).toBe(400);
    expect(res.body.error.issues).toEqual([
      { path: "variants.0.price", message: "Enter a price above ₹0" },
    ]);
  });
});

describe("admin catalog", () => {
  test("a new pincode can be added to every product", async () => {
    await seedShop();
    const admin = await loginAdmin();

    const res = await api()
      .post("/admin/pincodes")
      .set(bearer(admin.token))
      .send({ code: "400005", area: "Nariman Point", addToAllProducts: true });
    const duplicate = await api()
      .post("/admin/pincodes")
      .set(bearer(admin.token))
      .send({ code: "400005", area: "Again", addToAllProducts: false });

    expect(res.status).toBe(201);
    expect(await Product.countDocuments({ pincodes: "400005" })).toBe(3);
    // With the field, so that the form shows it at the box and clears it once it's corrected.
    expect(duplicate.status).toBe(400);
    expect(duplicate.body.error.issues).toMatchObject([{ path: "code" }]);
  });

  test("a pincode pinned on the map is offered for Detect my location", async () => {
    await seedShop();
    const admin = await loginAdmin();
    const pin = { lat: 18.9322, lng: 72.8347 };

    const res = await api()
      .patch(`/admin/pincodes/${PINCODE}`)
      .set(bearer(admin.token))
      .send({ pin });
    const bad = await api()
      .patch(`/admin/pincodes/${PINCODE}`)
      .set(bearer(admin.token))
      .send({ pin: { lat: 200, lng: 0 } });
    const areas = (await api().get("/pincodes")).body.items as { code: string; pin: unknown }[];

    expect(res.status).toBe(200);
    expect(res.body.pin).toEqual(pin);
    expect(bad.status).toBe(400);
    expect(areas.find((a) => a.code === PINCODE)?.pin).toEqual(pin);
  });

  test("new products get a unique link name", async () => {
    const shop = await seedShop();
    const admin = await loginAdmin();
    const create = (name: string) =>
      api()
        .post("/admin/products")
        .set(bearer(admin.token))
        .send({
          name,
          categoryId: String(shop.category._id),
          pincodes: [PINCODE],
          variants: [{ label: "500 g", mrp: 2000, price: 1800, stock: 4 }],
        });

    expect((await create("Salt!")).body.slug).toBe("salt-2");
    expect((await create("(Salt)")).body.slug).toBe("salt-3");
  });

  test("uploaded images are resized, saved as WebP and served with long caching", async () => {
    const admin = await loginAdmin();
    const photo = await sharp({
      create: { width: 1200, height: 800, channels: 3, background: "#ff8800" },
    })
      .jpeg()
      .toBuffer();

    const res = await api()
      .post("/admin/uploads?kind=product")
      .set(bearer(admin.token))
      .attach("file", photo, { filename: "rice.jpg", contentType: "image/jpeg" });

    expect(res.status).toBe(201);
    expect(res.body.id).toMatch(/^product\/[0-9a-f-]{36}$/);
    const small = await api().get(`/media/${res.body.id}-sm.webp`);
    expect(small.status).toBe(200);
    expect(small.headers["content-type"]).toBe("image/webp");
    expect(small.headers["cache-control"]).toBe("public, max-age=31536000, immutable");
    expect(await sharp(small.body).metadata()).toMatchObject({ format: "webp", width: 320 });

    const large = await api().get(new URL(res.body.url).pathname);
    expect((await sharp(large.body).metadata()).width).toBe(960);
  });

  test("a banner picture that would have to be enlarged is refused", async () => {
    const admin = await loginAdmin();
    const upload = async (width: number, height: number, orientation = 1) => {
      const picture = await sharp({ create: { width, height, channels: 3, background: "#ff8800" } })
        .withMetadata({ orientation })
        .jpeg()
        .toBuffer();
      return api()
        .post("/admin/uploads?kind=banner")
        .set(bearer(admin.token))
        .attach("file", picture, { filename: "a.jpg", contentType: "image/jpeg" });
    };

    const small = await upload(1655, 828);
    expect(small.status).toBe(400);
    expect(small.body.error.message).toBe(
      "This picture is 1655 × 828 pixels. A banner needs at least 1656 × 828.",
    );
    // A photo saved lying down, with a note to turn it: 1700 × 900 is seen as 900 × 1700.
    expect((await upload(1700, 900, 6)).status).toBe(400);

    const big = await upload(3000, 3000);
    expect(big.status).toBe(201);
    const saved = await api().get(new URL(big.body.url).pathname);
    expect(await sharp(saved.body).metadata()).toMatchObject({ width: 1656, height: 828 });
  });

  test("an image that doesn't exist is a 404 that isn't cached", async () => {
    for (const file of ["product/nope-sm.webp", "product/..%2Fsecret.webp", "product", ""]) {
      const res = await api().get(`/media/${file}`);
      expect(res.status).toBe(404);
      expect(res.headers["cache-control"]).toBeUndefined();
    }
  });

  test("files that aren't images are refused", async () => {
    const admin = await loginAdmin();

    const res = await api()
      .post("/admin/uploads?kind=product")
      .set(bearer(admin.token))
      .attach("file", Buffer.from("hello"), { filename: "a.txt", contentType: "text/plain" });

    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe("Please choose a JPEG, PNG or WebP image");
  });

  test("a photo over the size limit is refused with the limit", async () => {
    const admin = await loginAdmin();

    const res = await api()
      .post("/admin/uploads?kind=product")
      .set(bearer(admin.token))
      .attach("file", Buffer.alloc(10 * 1024 * 1024 + 1), {
        filename: "big.jpg",
        contentType: "image/jpeg",
      });

    expect(res.status).toBe(413);
    expect(res.body.error.message).toBe("The image is over 10 MB. Please choose a smaller one.");
  });

  test("a saved UPI ID can be changed but not emptied, as unpaid orders need it", async () => {
    await seedShop();
    const admin = await loginAdmin();
    const save = (body: object) =>
      api().patch("/admin/settings").set(bearer(admin.token)).send(body);

    const emptied = await save({ upiVpa: "", upiEnabled: false });
    expect(emptied.status).toBe(400);
    expect(emptied.body.error.issues[0].path).toBe("upiVpa");

    expect((await save({ upiVpa: "shop@okaxis", upiEnabled: false })).status).toBe(200);
    // Saving the form without changing anything.
    expect((await save({})).body.upiVpa).toBe("shop@okaxis");
  });

  test("UPI can't be turned on without the shop's UPI ID", async () => {
    await seedShop({ upiVpa: "", upiEnabled: false });
    const admin = await loginAdmin();

    const res = await api()
      .patch("/admin/settings")
      .set(bearer(admin.token))
      .send({ upiEnabled: true });

    expect(res.status).toBe(400);
    expect(res.body.error.issues[0].path).toBe("upiVpa");
  });
});
