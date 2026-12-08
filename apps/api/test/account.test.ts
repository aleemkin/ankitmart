import { describe, expect, test } from "vitest";
import { Order } from "../src/modules/orders/order.model.ts";
import { Address } from "../src/modules/users/address.model.ts";
import { User } from "../src/modules/users/user.model.ts";
import { addAddress, api, bearer, loginAdmin, loginUser, orderBody, seedShop } from "./helpers.ts";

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
    expect(adminView.body.customer).toEqual({ id: null, name: "Deleted customer", phone: "" });
  });
});
