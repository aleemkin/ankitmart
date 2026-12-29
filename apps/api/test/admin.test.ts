import sharp from "sharp";
import { describe, expect, test, vi } from "vitest";
import { Banner } from "../src/modules/banners/banner.model.ts";
import { listBanners } from "../src/modules/banners/banners.service.ts";
import { Category } from "../src/modules/categories/category.model.ts";
import { SettingsModel } from "../src/modules/settings/settings.model.ts";
import { Slot } from "../src/modules/slots/slot.model.ts";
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
        create: { width: 1656, height: 828, channels: 3, background: "#22aa55" },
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
  test("the admin chooses the app's theme, and only one the app knows", async () => {
    await seedShop();
    const admin = await asAdmin();
    // Saved before there were themes: the app's own look.
    await SettingsModel.collection.updateOne({}, { $unset: { appTheme: "" } });
    expect((await api().get("/settings/public")).body.appTheme).toBe("classic");
    expect((await admin.patch("/admin/settings", { appTheme: "diwali" })).status).toBe(200);
    expect((await api().get("/settings/public")).body.appTheme).toBe("diwali");
    for (const appTheme of ["halloween", "auto"]) {
      expect((await admin.patch("/admin/settings", { appTheme })).status).toBe(400);
    }
    expect((await api().patch("/admin/settings").send({ appTheme: "holi" })).status).toBe(401);
  });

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
  test("only active banners within their dates are shown, and a cleared date is removed", async () => {
    const admin = await asAdmin();
    const imageId = await admin.upload("banner");
    const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString();
    const shown = async () =>
      (await api().get("/banners")).body.items.map((b: { id: string }) => b.id);

    const now = await admin.post("/admin/banners", { imageId, endsAt: day(1) });
    await admin.post("/admin/banners", { imageId, startsAt: day(1) });
    await admin.post("/admin/banners", { imageId, isActive: false });
    expect(now.status).toBe(201);
    expect(await shown()).toEqual([now.body.id]);
    expect((await admin.get("/admin/banners")).body.items).toHaveLength(3);

    const saved = await admin.put(`/admin/banners/${now.body.id}`, { imageId });
    expect(saved.body).toEqual({
      id: now.body.id,
      image: now.body.image,
      sortOrder: 0,
      isActive: true,
    });
    const backwards = { imageId, startsAt: day(2), endsAt: day(1) };
    expect((await admin.post("/admin/banners", backwards)).body.error.issues[0].path).toBe(
      "endsAt",
    );
  });

  test("a banner takes the position it's given and the others make room", async () => {
    const admin = await asAdmin();
    const imageId = await admin.upload("banner");
    const ids: string[] = [];
    for (let i = 0; i < 4; i++)
      ids.push((await admin.post("/admin/banners", { imageId })).body.id as string);
    const [a, b, c, d] = ids;
    const order = async (path = "/banners") =>
      (await admin.get(path)).body.items.map((x: { id: string }) => x.id);
    expect(await order()).toEqual([a, b, c, d]);

    // Banners saved before positions were kept apart can share one.
    await Banner.updateMany({}, { $set: { sortOrder: 2 } });
    const moved = await admin.put(`/admin/banners/${d}`, { imageId, sortOrder: 1 });
    expect(moved.body.sortOrder).toBe(1);
    expect(await order()).toEqual([a, d, b, c]);
    expect(await order("/admin/banners")).toEqual([a, d, b, c]);

    await admin.put(`/admin/banners/${a}`, { imageId, sortOrder: 99 });
    expect(await order()).toEqual([d, b, c, a]);
    // Saving without a position leaves it where it is.
    await admin.put(`/admin/banners/${b}`, { imageId });
    expect(await order()).toEqual([d, b, c, a]);
    const items = (await admin.get("/admin/banners")).body.items;
    expect(items.map((x: { sortOrder: number }) => x.sortOrder)).toEqual([0, 1, 2, 3]);
  });

  test("8 can be on at once; switched-off and ended ones take no place", async () => {
    const admin = await asAdmin();
    const imageId = await admin.upload("banner");
    const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString();
    const add = (more: object = {}) => admin.post("/admin/banners", { imageId, ...more });

    const off = await add({ isActive: false });
    const ended = await add({ startsAt: day(-3), endsAt: day(-1) });
    const first = await add();
    for (let i = 0; i < 6; i++) expect((await add()).status).toBe(201);
    expect((await add({ startsAt: day(5) })).status).toBe(201); // waits for its day, as the 8th

    const ninth = await add();
    expect(ninth.status).toBe(400);
    expect(ninth.body.error.issues).toEqual([
      {
        path: "isActive",
        message: "All 8 places are taken. Switch a banner off to show this one.",
      },
    ]);
    // Neither can come on by being edited, and nothing was changed by trying.
    const save = (id: string, more: object = {}) =>
      admin.put(`/admin/banners/${id}`, { imageId, ...more });
    expect((await save(off.body.id)).status).toBe(400);
    expect((await save(ended.body.id, { endsAt: day(1) })).status).toBe(400);
    const items = (await admin.get("/admin/banners")).body.items as { id: string }[];
    expect(items).toHaveLength(10);
    expect(items.find((b) => b.id === off.body.id)).toMatchObject({ isActive: false });

    // One that is on can still be edited, and switching it off makes room.
    expect((await save(first.body.id, { sortOrder: 0 })).status).toBe(200);
    expect((await add({ isActive: false })).status).toBe(201);
    expect((await save(first.body.id, { isActive: false })).status).toBe(200);
    expect((await save(off.body.id)).status).toBe(200);
  });

  test("a banner's whole first and last day count, in India time", async () => {
    const admin = await asAdmin();
    const imageId = await admin.upload("banner");
    // What the website sends for "26 December until 27 December".
    const startsAt = "2026-12-25T18:30:00.000Z";
    const endsAt = "2026-12-27T18:29:59.000Z";
    await admin.post("/admin/banners", { imageId, startsAt, endsAt });
    const shownAt = async (time: string) => {
      vi.useFakeTimers({ now: new Date(time), toFake: ["Date"] });
      try {
        return (await listBanners()).length;
      } finally {
        vi.useRealTimers();
      }
    };
    expect(await shownAt("2026-12-25T23:59:59+05:30")).toBe(0);
    expect(await shownAt("2026-12-26T00:00:00+05:30")).toBe(1);
    expect(await shownAt("2026-12-27T23:59:58+05:30")).toBe(1);
    expect(await shownAt("2026-12-28T00:00:00+05:30")).toBe(0);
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

    const snacks = await admin.post("/admin/categories", { name: "Snacks", sortOrder: 0 });
    expect(snacks.body.slug).toBe("snacks");
    expect(await names()).toEqual(["Snacks", "Staples"]);

    await admin.put(`/admin/categories/${snacks.body.id}`, { name: "Snacks", isActive: false });
    expect(await names()).toEqual(["Staples"]);

    const taken = await admin.post("/admin/categories", { name: "Other", slug: "staples" });
    expect(taken.status).toBe(409);
  });

  test("two can't have the same name", async () => {
    const shop = await seedShop();
    const admin = await asAdmin();
    const issues = [{ path: "name", message: "You already have a category with this name." }];
    expect((await admin.post("/admin/categories", { name: " STAPLES" })).body.error.issues).toEqual(
      issues,
    );
    const { id } = (await admin.post("/admin/categories", { name: "Snacks" })).body;
    const rename = (name: string) => admin.put(`/admin/categories/${id}`, { name });
    expect((await rename("staples")).body.error.issues).toEqual(issues);
    expect((await rename("snacks")).body.name).toBe("snacks");

    // Two from before this rule: either can still be hidden.
    await Category.updateOne({ _id: id }, { $set: { name: "Staples" } });
    const hide = { name: "Staples", isActive: false };
    expect((await admin.put(`/admin/categories/${id}`, hide)).status).toBe(200);
    await admin.put(`/admin/categories/${shop.category._id}`, { name: "Rice" });
    expect((await admin.post("/admin/categories", { name: "Staples" })).body.error.message).toBe(
      "You already have a category with this name. It's hidden.",
    );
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

  test("two can't have the same label", async () => {
    const shop = await seedShop();
    const admin = await asAdmin();
    const again = { label: "5–7 pm ", startTime: "05:00" };
    const issues = [{ path: "label", message: "You already have a slot with this label" }];
    expect((await admin.post("/admin/slots", again)).body.error.issues).toEqual(issues);
    const morning = (await admin.post("/admin/slots", { label: "7–9 AM", startTime: "07:00" }))
      .body;
    expect((await admin.put(`/admin/slots/${morning.id}`, again)).body.error.issues).toEqual(
      issues,
    );
    // Two from before this rule: either can still be switched off.
    await Slot.updateOne({ _id: morning.id }, { $set: { label: "5–7 PM" } });
    const off = { label: "5–7 PM", startTime: "17:00", isActive: false };
    expect((await admin.put(`/admin/slots/${shop.slot._id}`, off)).status).toBe(200);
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

describe("orders", () => {
  test("a step on an order the customer cancelled is refused, and says who cancelled it", async () => {
    const { shop, user, addressId, place } = await customer();
    const { body } = await place(orderBody(addressId, String(shop.slot._id), [shop.salt1kg()]));
    await api().post(`/orders/${body.id}/cancel`).set(bearer(user.token)).send({});
    const admin = await asAdmin();

    const refused = await admin.patch(`/admin/orders/${body.id}/status`, { status: "confirmed" });
    expect(refused.status).toBe(409);
    expect(refused.body.error.message).toBe("This order was cancelled.");

    const { statusHistory } = (await admin.get(`/admin/orders/${body.id}`)).body;
    expect(statusHistory.at(-1)).toMatchObject({ status: "cancelled", by: "customer" });
  });
});
