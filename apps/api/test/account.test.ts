import { describe, expect, test, vi } from "vitest";
import { deleteFirebaseUser } from "../src/lib/firebase.ts";
import { Admin } from "../src/modules/auth/admin.model.ts";
import { Order } from "../src/modules/orders/order.model.ts";
import { Pincode } from "../src/modules/pincodes/pincode.model.ts";
import { Address } from "../src/modules/users/address.model.ts";
import { User } from "../src/modules/users/user.model.ts";
import {
  addAddress,
  api,
  bearer,
  customer,
  loginAdmin,
  loginUser,
  OTHER_PINCODE,
  orderBody,
  PINCODE,
  seedShop,
} from "./helpers.ts";

describe("addresses", () => {
  test("there is always exactly one default address", async () => {
    const user = await loginUser();
    const first = await addAddress(user.token);
    const second = await addAddress(user.token);
    const defaults = async () =>
      (await api().get("/addresses").set(bearer(user.token))).body.items
        .filter((a: { isDefault: boolean }) => a.isDefault)
        .map((a: { id: string }) => a.id);

    expect(await defaults()).toEqual([first]);

    await api().patch(`/addresses/${second}`).set(bearer(user.token)).send({ isDefault: true });
    expect(await defaults()).toEqual([second]);

    await api().delete(`/addresses/${second}`).set(bearer(user.token));
    expect(await defaults()).toEqual([first]);
  });

  test("a customer can save up to 20", async () => {
    const user = await loginUser();
    for (let i = 0; i < 20; i++) await addAddress(user.token);
    const [saved] = (await api().get("/addresses").set(bearer(user.token))).body.items;
    const { id, isDefault: _, ...address } = saved;
    const add = () => api().post("/addresses").set(bearer(user.token)).send(address);

    const refused = await add();
    expect(refused.status).toBe(409);
    expect(refused.body.error.message).toBe("You can save up to 20 addresses. Delete one first.");
    await api().delete(`/addresses/${id}`).set(bearer(user.token));
    expect((await add()).status).toBe(201);
  });

  test("a name has at least 2 letters or digits that can be seen, in any script", async () => {
    const user = await loginUser();
    const rename = (name: string) => api().patch("/me").set(bearer(user.token)).send({ name });
    for (const name of ["\u200b\u200b\u200b", "\u200bA\u200b", ". -"]) {
      const res = await rename(name);
      expect(res.status).toBe(400);
      expect(res.body.error.issues[0].message).toBe("Enter at least 2 letters");
    }
    // One letter with a vowel sign.
    for (const name of ["शी", "Al", "José"]) expect((await rename(name)).body.name).toBe(name);
  });

  test("customers can't change someone else's address", async () => {
    const owner = await loginUser();
    const addressId = await addAddress(owner.token);
    const other = await loginUser("+919833333333");

    const res = await api()
      .patch(`/addresses/${addressId}`)
      .set(bearer(other.token))
      .send({ label: "Mine now" });

    expect(res.status).toBe(404);
  });

  describe("the map pin and the pincode", () => {
    const FORT = { lat: 18.9322, lng: 72.8347 };
    const COLABA = { lat: 18.9067, lng: 72.8147 };
    const ANDHERI = { lat: 19.1136, lng: 72.8697 };

    async function pinnedShop() {
      await seedShop();
      await Pincode.updateOne({ code: PINCODE }, { area: "Fort", pin: FORT });
      const user = await loginUser();
      const id = await addAddress(user.token);
      const patch = (body: object) =>
        api().patch(`/addresses/${id}`).set(bearer(user.token)).send(body);
      return { user, id, patch };
    }

    test("a pin far from the pincode's area is refused, on the map's field", async () => {
      const { user } = await pinnedShop();
      const {
        id: _,
        isDefault: __,
        ...address
      } = (await api().get("/addresses").set(bearer(user.token))).body.items[0];
      const add = (location: object) =>
        api()
          .post("/addresses")
          .set(bearer(user.token))
          .send({ ...address, location });

      const far = await add(ANDHERI);
      expect(far.status).toBe(400);
      const message = `The pin is 21 km from Fort (${PINCODE}). Move the map to your door, or correct the pincode. If your pin is right, please contact the shop.`;
      expect(far.body.error.issues).toEqual([{ path: "location", message }]);
      expect(await Address.find().distinct("_id")).toHaveLength(1);

      // The next area over is near enough.
      expect((await add(COLABA)).status).toBe(201);
    });

    test("changing only the pin or only the pincode is checked against the other", async () => {
      const { patch } = await pinnedShop();
      expect((await patch({ location: ANDHERI })).status).toBe(400);

      // Colaba has no pin yet, so nothing can be said about it.
      expect((await patch({ pincode: OTHER_PINCODE, location: ANDHERI })).status).toBe(200);
      expect((await patch({ pincode: PINCODE })).status).toBe(400);
      expect((await patch({ pincode: PINCODE, location: FORT })).status).toBe(200);
    });

    test("an address saved before the area was pinned can still be renamed", async () => {
      const { id, patch } = await pinnedShop();
      await Address.updateOne({ _id: id }, { "location.coordinates": [ANDHERI.lng, ANDHERI.lat] });
      expect((await patch({ label: "Office", isDefault: true })).status).toBe(200);
      expect((await patch({ pincode: PINCODE })).status).toBe(400);
    });
  });
});

describe("account deletion", () => {
  test("waits until open orders are delivered, then removes the customer's details", async () => {
    const shop = await seedShop();
    const user = await loginUser();
    const admin = await loginAdmin();
    const addressId = await addAddress(user.token);
    const order = await api()
      .post("/orders")
      .set(bearer(user.token))
      .send(orderBody(addressId, String(shop.slot._id), [shop.salt1kg()]));

    const blocked = await api().get("/me/deletion").set(bearer(user.token));
    expect(blocked.body.allowed).toBe(false);
    expect((await api().delete("/me").set(bearer(user.token))).status).toBe(409);

    await api()
      .post(`/admin/orders/${order.body.id}/deliver`)
      .set(bearer(admin.token))
      .send({ collectedVia: "upi" });
    expect((await api().get("/me/deletion").set(bearer(user.token))).body).toEqual({
      allowed: true,
    });

    expect((await api().delete("/me").set(bearer(user.token))).status).toBe(200);
    expect(await User.countDocuments()).toBe(0);
    expect(await Address.countDocuments()).toBe(0);
    expect((await api().get("/me").set(bearer(user.token))).status).toBe(401);

    // The shop keeps the order for its records, without who placed it.
    const kept = await Order.findById(order.body.id).lean();
    expect(kept).toMatchObject({
      userId: null,
      address: { name: "Deleted customer", phone: "", line1: "", location: null },
    });
    const adminView = await api().get(`/admin/orders/${order.body.id}`).set(bearer(admin.token));
    expect(adminView.body.customer).toEqual({
      id: null,
      name: "Deleted customer",
      phone: "",
      isBlocked: false,
    });
  });

  test("waits for a refund, and nothing is lost if Firebase can't be reached", async () => {
    const { shop, user, addressId, place } = await customer();
    const admin = await loginAdmin();
    const order = await place(
      orderBody(addressId, String(shop.slot._id), [shop.salt1kg()], { paymentMethod: "upi" }),
    );
    await api()
      .post(`/orders/${order.body.id}/payment`)
      .set(bearer(user.token))
      .send({ utr: "123123123123" });
    await api().post(`/orders/${order.body.id}/cancel`).set(bearer(user.token)).send({});
    const remove = () => api().delete("/me").set(bearer(user.token));

    expect((await remove()).body.error.code).toBe("ACCOUNT_DELETION_BLOCKED");
    await api().post(`/admin/orders/${order.body.id}/refund`).set(bearer(admin.token)).send({});

    vi.mocked(deleteFirebaseUser).mockRejectedValueOnce(new Error("Firebase is down"));
    expect((await remove()).status).toBe(500);
    expect(await User.countDocuments()).toBe(1);
    expect(await Address.countDocuments()).toBe(1);

    expect((await remove()).status).toBe(200);
    expect(await User.countDocuments()).toBe(0);
  });

  test("waits while a delivered order's payment is unchecked, but not once it's not found", async () => {
    const { shop, user, addressId, place } = await customer();
    const admin = await loginAdmin();
    const order = await place(
      orderBody(addressId, String(shop.slot._id), [shop.salt1kg()], { paymentMethod: "upi" }),
    );
    const act = (action: string) =>
      api().post(`/admin/orders/${order.body.id}/${action}`).set(bearer(admin.token)).send({});
    await api()
      .post(`/orders/${order.body.id}/payment`)
      .set(bearer(user.token))
      .send({ utr: "123123123123" });
    await act("deliver");

    const blocked = await api().get("/me/deletion").set(bearer(user.token));
    expect(blocked.body.allowed).toBe(false);
    expect(blocked.body.reason).toContain("still checking your UPI payment");
    expect((await api().delete("/me").set(bearer(user.token))).status).toBe(409);

    await act("payment/reject");
    expect((await api().delete("/me").set(bearer(user.token))).status).toBe(200);
  });

  test("removes what the customer typed when cancelling, and keeps the shop's own reasons", async () => {
    const { shop, user, addressId, place } = await customer();
    const admin = await loginAdmin();
    const order = () => place(orderBody(addressId, String(shop.slot._id), [shop.salt1kg()]));
    const [mine, theirs] = [await order(), await order()];
    await api()
      .post(`/orders/${mine.body.id}/cancel`)
      .set(bearer(user.token))
      .send({ reason: "Call Asha on 98765" });
    await api()
      .patch(`/admin/orders/${theirs.body.id}/status`)
      .set(bearer(admin.token))
      .send({ status: "cancelled", reason: "Nobody at home" });
    expect((await api().delete("/me").set(bearer(user.token))).status).toBe(200);

    expect(JSON.stringify(await Order.findById(mine.body.id).lean())).not.toContain("Asha");
    const kept = await Order.findById(theirs.body.id).lean();
    expect(kept?.cancelReason).toBe("Nobody at home");
    expect(kept?.statusHistory.at(-1)).toMatchObject({ by: "admin", note: "Nobody at home" });
  });

  test("an order placed at the same moment never outlives the account", async () => {
    const shop = await seedShop();
    for (const n of [1, 2, 3, 4, 5]) {
      const user = await loginUser(`+91980000000${n}`);
      const addressId = await addAddress(user.token);
      const [order, removed] = await Promise.all([
        api()
          .post("/orders")
          .set(bearer(user.token))
          .send(orderBody(addressId, String(shop.slot._id), [shop.salt1kg()])),
        api().delete("/me").set(bearer(user.token)),
      ]);
      // One of the two wins; the other is refused.
      expect([order.status === 201, removed.status === 200].filter(Boolean)).toHaveLength(1);
      const left = await Order.countDocuments({ userId: user.userId });
      expect(left).toBe(await User.countDocuments({ _id: user.userId }));
    }
  });
});

describe("push tokens", () => {
  test("a phone's token follows the account it is logged in to, and goes on logout", async () => {
    const first = await loginUser();
    const second = await loginUser("+919833333333");
    const save = (token: string) =>
      api().post("/me/fcm-token").set(bearer(token)).send({ token: "phone-token-1" });
    const tokensOf = async (id: string) => (await User.findById(id).lean())?.fcmTokens;

    await save(first.token);
    await save(first.token);
    expect(await tokensOf(first.userId)).toEqual(["phone-token-1"]);

    await save(second.token);
    expect(await tokensOf(first.userId)).toEqual([]);
    expect(await tokensOf(second.userId)).toEqual(["phone-token-1"]);

    await api()
      .post("/auth/logout")
      .send({ client: "app", refreshToken: second.refreshToken, fcmToken: "phone-token-1" });
    expect(await tokensOf(second.userId)).toEqual([]);
  });

  test("the admin's phones are saved too, and only the 5 newest are kept", async () => {
    const admin = await loginAdmin();
    // Phone 1 opens the app again after the others, so it counts as new.
    for (const n of [1, 2, 3, 4, 5, 1, 6]) {
      const res = await api()
        .post("/admin/fcm-token")
        .set(bearer(admin.token))
        .send({ token: `admin-phone-${n}` });
      expect(res.status).toBe(200);
    }

    const saved = await Admin.findOne().lean();
    expect(saved?.fcmTokens).toEqual([3, 4, 5, 1, 6].map((n) => `admin-phone-${n}`));
  });
});
