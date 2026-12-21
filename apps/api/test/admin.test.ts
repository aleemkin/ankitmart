import sharp from "sharp";
import { describe, expect, test } from "vitest";
import { SettingsModel } from "../src/modules/settings/settings.model.ts";
import { api, bearer, customer, loginAdmin, loginUser, orderBody, seedShop } from "./helpers.ts";

/** Requests as the logged-in admin. */
async function asAdmin() {
  const { token } = await loginAdmin();
  const send = (method: "post" | "put" | "patch", path: string, body: object) =>
    api()[method](path).set(bearer(token)).send(body);
  return {
    get: (path: string) => api().get(path).set(bearer(token)),
    post: (path: string, body: object) => send("post", path, body),
    put: (path: string, body: object) => send("put", path, body),
    patch: (path: string, body: object) => send("patch", path, body),
    async upload(kind: string) {
      const photo = await sharp({
        create: { width: 60, height: 30, channels: 3, background: "#22aa55" },
      })
        .png()
        .toBuffer();
      const res = await api()
        .post(`/admin/uploads?kind=${kind}`)
        .set(bearer(token))
        .attach("file", photo, { filename: "a.png", contentType: "image/png" });
      return res.body.id as string;
    },
  };
}

describe("settings", () => {
  test("customers see what the admin saves, such as the phone number to call", async () => {
    await seedShop();
    const admin = await asAdmin();

    const saved = await admin.patch("/admin/settings", {
      shopPhone: "+919812345678",
      storeOpen: false,
    });
    const shown = await api().get("/settings/public");

    expect(saved.status).toBe(200);
    expect(shown.body).toMatchObject({ shopPhone: "+919812345678", storeOpen: false });
    expect(shown.body).not.toHaveProperty("key");
    expect((await admin.patch("/admin/settings", { shopPhone: "123" })).status).toBe(400);
    expect((await admin.patch("/admin/settings", { shopPhone: "" })).body.shopPhone).toBe("");
  });

  test("a setting added after the shop was set up gets its default", async () => {
    await seedShop();
    await SettingsModel.collection.updateOne({}, { $unset: { shopPhone: "" } });

    expect((await api().get("/settings/public")).body.shopPhone).toBe("");
  });

  test("one payment method always stays on", async () => {
    await seedShop({ upiEnabled: false });
    const admin = await asAdmin();

    expect((await admin.patch("/admin/settings", { codEnabled: false })).status).toBe(400);
  });
});

describe("banners", () => {
  test("only active banners within their dates are shown, and a cleared field is removed", async () => {
    const admin = await asAdmin();
    const imageId = await admin.upload("banner");
    const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString();
    const shown = async () =>
      (await api().get("/banners")).body.items.map((b: { title?: string }) => b.title);

    const now = await admin.post("/admin/banners", { imageId, title: "Now", endsAt: day(1) });
    await admin.post("/admin/banners", { imageId, title: "Later", startsAt: day(1) });
    await admin.post("/admin/banners", { imageId, title: "Off", isActive: false });
    expect(now.status).toBe(201);
    expect(await shown()).toEqual(["Now"]);
    expect((await admin.get("/admin/banners")).body.items).toHaveLength(3);

    const saved = await admin.put(`/admin/banners/${now.body.id}`, { imageId, sortOrder: 2 });
    expect(saved.body).toEqual({
      id: now.body.id,
      image: now.body.image,
      sortOrder: 2,
      isActive: true,
    });
  });

  test("an image of another kind, or one never uploaded, is refused", async () => {
    const admin = await asAdmin();
    const product = await admin.upload("product");
    const missing = "banner/00000000-0000-0000-0000-000000000000";

    expect((await admin.post("/admin/banners", { imageId: product })).status).toBe(400);
    expect((await admin.post("/admin/banners", { imageId: missing })).status).toBe(400);
  });
});

describe("categories", () => {
  test("are listed in their order, without switched-off ones", async () => {
    await seedShop();
    const admin = await asAdmin();
    const names = async () =>
      (await api().get("/categories")).body.items.map((c: { name: string }) => c.name);

    const snacks = await admin.post("/admin/categories", { name: "Snacks", sortOrder: -1 });
    expect(snacks.body.slug).toBe("snacks");
    expect(await names()).toEqual(["Snacks", "Staples"]);

    await admin.put(`/admin/categories/${snacks.body.id}`, { name: "Snacks", isActive: false });
    expect(await names()).toEqual(["Staples"]);

    const taken = await admin.post("/admin/categories", { name: "Other", slug: "staples" });
    expect(taken.status).toBe(409);
  });
});

describe("slots", () => {
  test("customers can pick only slots that are switched on", async () => {
    const shop = await seedShop();
    const admin = await asAdmin();
    const tomorrow = async () =>
      (await api().get("/slots")).body.days[1].slots.map((s: { label: string }) => s.label);

    await admin.post("/admin/slots", { label: "7–9 AM", startTime: "07:00" });
    expect(await tomorrow()).toEqual(["7–9 AM", "5–7 PM"]);

    const off = { label: "5–7 PM", startTime: "17:00", isActive: false };
    expect((await admin.put(`/admin/slots/${shop.slot._id}`, off)).body.isActive).toBe(false);
    expect(await tomorrow()).toEqual(["7–9 AM"]);
    expect((await admin.get("/admin/slots")).body.items).toHaveLength(2);
  });
});

describe("customers", () => {
  test("are found by name or phone, with their number of orders", async () => {
    const { shop, user, addressId, place } = await customer();
    await place(orderBody(addressId, String(shop.slot._id), [shop.salt1kg()]));
    await api().patch("/me").set(bearer(user.token)).send({ name: "Asha Rao" });
    await loginUser("+919811111111");
    const admin = await asAdmin();
    const find = async (q: string) =>
      (await admin.get(`/admin/customers?q=${encodeURIComponent(q)}`)).body.items;

    expect(await find("")).toHaveLength(2);
    expect(await find("asha")).toEqual([
      expect.objectContaining({ name: "Asha Rao", orderCount: 1 }),
    ]);
    expect(await find("98111 11111")).toEqual([
      expect.objectContaining({ phone: "+919811111111", orderCount: 0 }),
    ]);
    expect(await find("(")).toEqual([]);
  });
});
