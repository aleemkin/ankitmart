import { describe, expect, test } from "vitest";
import { istDate } from "../src/lib/time.ts";
import { Order } from "../src/modules/orders/order.model.ts";
import { SettingsModel } from "../src/modules/settings/settings.model.ts";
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
  stockOf,
} from "./helpers.ts";

describe("POST /cart/quote", () => {
  test("marks lines that can't be ordered as they are", async () => {
    const shop = await seedShop();
    const res = await api()
      .post("/cart/quote")
      .send({ pincode: PINCODE, items: [shop.rice1kg(2), shop.rice5kg(3), shop.sugar1kg()] });

    expect(res.status).toBe(200);
    expect(res.body.lines.map((l: { problem: string | null }) => l.problem)).toEqual([
      null,
      "not_enough_stock",
      "not_in_pincode",
    ]);
    expect(res.body.subtotal).toBe(24000);
    expect(res.body.total).toBe(24000 + 2000);
    expect(res.body.canOrder).toBe(false);
    expect(res.body.blockers).toEqual(["items_need_attention"]);
  });

  test("shows what's missing to reach the minimum order", async () => {
    const shop = await seedShop({ minOrderValue: 50000 });
    const res = await api()
      .post("/cart/quote")
      .send({ pincode: PINCODE, items: [shop.salt1kg()] });

    expect(res.body.blockers).toEqual(["below_min_order"]);
    expect(res.body.minOrderValue - res.body.subtotal).toBe(50000 - 2800);
  });

  test("a closed shop or an unserved pincode can't order", async () => {
    const shop = await seedShop({ storeOpen: false });
    const res = await api()
      .post("/cart/quote")
      .send({ pincode: "110001", items: [shop.salt1kg()] });

    expect(res.body.canOrder).toBe(false);
    expect(res.body.blockers).toEqual(["store_closed", "pincode_not_served"]);
  });
});

describe("POST /orders", () => {
  test("places the order with prices from the database and takes the stock", async () => {
    const { shop, addressId, place } = await customer();
    const res = await place(orderBody(addressId, String(shop.slot._id), [shop.rice1kg(3)]));

    expect(res.status).toBe(201);
    expect(res.body.orderNo).toMatch(/^AM-[2-9A-HJ-NP-Z]{6}$/);
    expect(res.body.status).toBe("placed");
    expect(res.body.amounts).toEqual({
      subtotal: 36000,
      deliveryFee: 2000,
      expressFee: 0,
      total: 38000,
    });
    expect(res.body.delivery.slot.label).toBe("5–7 PM");
    expect(await stockOf(shop.rice._id)).toBe(7);
  });

  test("the same idempotency key returns the same order and takes the stock once", async () => {
    const { shop, addressId, place } = await customer();
    const body = orderBody(addressId, String(shop.slot._id), [shop.rice1kg(2)]);

    const [first, second] = await Promise.all([place(body), place(body)]);
    const third = await place(body);

    expect(first.status).toBe(201);
    expect(second.body.id).toBe(first.body.id);
    expect(third.body.id).toBe(first.body.id);
    expect(await Order.countDocuments()).toBe(1);
    expect(await stockOf(shop.rice._id)).toBe(8);
  });

  test("two customers can't both buy the last unit", async () => {
    const shop = await seedShop();
    const a = await loginUser("+919800000001");
    const b = await loginUser("+919800000002");
    const [addrA, addrB] = [await addAddress(a.token), await addAddress(b.token)];
    const slotId = String(shop.slot._id);

    const results = await Promise.all([
      api()
        .post("/orders")
        .set(bearer(a.token))
        .send(orderBody(addrA, slotId, [shop.rice5kg()])),
      api()
        .post("/orders")
        .set(bearer(b.token))
        .send(orderBody(addrB, slotId, [shop.rice5kg()])),
    ]);

    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(results.find((r) => r.status === 409)?.body.error.code).toBe("OUT_OF_STOCK");
    expect(await stockOf(shop.rice._id, 1)).toBe(0);
  });

  test("an order with one missing item takes no stock at all", async () => {
    const { shop, addressId, place } = await customer();
    const res = await place(
      orderBody(addressId, String(shop.slot._id), [shop.rice1kg(2), shop.rice5kg(2)]),
    );

    expect(res.status).toBe(409);
    expect(res.body.error).toMatchObject({
      code: "OUT_OF_STOCK",
      message: "Only 1 of Basmati Rice (5 kg) left. Please reduce the quantity.",
    });
    expect(await stockOf(shop.rice._id)).toBe(10);
    expect(await Order.countDocuments()).toBe(0);
  });

  test("refuses items not sold in the address's pincode", async () => {
    const { shop, addressId, place } = await customer();
    const res = await place(orderBody(addressId, String(shop.slot._id), [shop.sugar1kg()]));

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("ITEM_UNAVAILABLE");
  });

  test("checks the shop's switches when the order is placed", async () => {
    const { shop, addressId, place } = await customer();
    const slotId = String(shop.slot._id);

    await SettingsModel.updateOne({}, { $set: { expressEnabled: false } });
    const express = await place(
      orderBody(addressId, slotId, [shop.salt1kg()], { delivery: { type: "express" } }),
    );
    expect(express.body.error.code).toBe("EXPRESS_UNAVAILABLE");

    await SettingsModel.updateOne({}, { $set: { minOrderValue: 100000 } });
    const small = await place(orderBody(addressId, slotId, [shop.salt1kg()]));
    expect(small.body.error.code).toBe("BELOW_MIN_ORDER");
    expect(await stockOf(shop.salt._id)).toBe(5);

    await SettingsModel.updateOne({}, { $set: { storeOpen: false } });
    const closed = await place(orderBody(addressId, slotId, [shop.salt1kg()]));
    expect(closed.body.error.code).toBe("STORE_CLOSED");
  });

  test("refuses a slot date other than today or tomorrow", async () => {
    const { shop, addressId, place } = await customer();
    const res = await place(
      orderBody(addressId, String(shop.slot._id), [shop.salt1kg()], {
        delivery: { type: "slot", slotId: String(shop.slot._id), date: "2020-01-01" },
      }),
    );

    expect(res.body.error.code).toBe("SLOT_UNAVAILABLE");
  });

  test("refuses an address in a pincode the shop doesn't deliver to", async () => {
    const { shop, user } = await customer();
    const addressId = await addAddress(user.token, "110001");
    const res = await api()
      .post("/orders")
      .set(bearer(user.token))
      .send(orderBody(addressId, String(shop.slot._id), [shop.salt1kg()]));

    expect(res.body.error.code).toBe("PINCODE_NOT_SERVED");
  });

  test("Express adds its fee", async () => {
    const { shop, addressId, place } = await customer();
    const res = await place(
      orderBody(addressId, String(shop.slot._id), [shop.salt1kg()], {
        delivery: { type: "express" },
      }),
    );

    expect(res.status).toBe(201);
    expect(res.body.amounts).toMatchObject({ deliveryFee: 2000, expressFee: 3000, total: 7800 });
  });
});

describe("cancelling", () => {
  test("puts the stock back, once", async () => {
    const { shop, user, addressId, place } = await customer();
    const order = await place(orderBody(addressId, String(shop.slot._id), [shop.rice1kg(4)]));
    const cancel = () =>
      api().post(`/orders/${order.body.id}/cancel`).set(bearer(user.token)).send({});

    const [first, second] = await Promise.all([cancel(), cancel()]);

    expect([first.status, second.status].sort()).toEqual([200, 409]);
    expect(await stockOf(shop.rice._id)).toBe(10);
  });

  test("customers can't cancel once the order is packed", async () => {
    const { shop, user, addressId, place } = await customer();
    const admin = await loginAdmin();
    const order = await place(orderBody(addressId, String(shop.slot._id), [shop.salt1kg()]));
    await api()
      .patch(`/admin/orders/${order.body.id}/status`)
      .set(bearer(admin.token))
      .send({ status: "packed" });

    const res = await api()
      .post(`/orders/${order.body.id}/cancel`)
      .set(bearer(user.token))
      .send({});

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("INVALID_STATE");
  });

  test("customers can't see or cancel someone else's order", async () => {
    const { shop, addressId, place } = await customer();
    const order = await place(orderBody(addressId, String(shop.slot._id), [shop.salt1kg()]));
    const other = await loginUser("+919811111111");

    const get = await api().get(`/orders/${order.body.id}`).set(bearer(other.token));
    const cancel = await api()
      .post(`/orders/${order.body.id}/cancel`)
      .set(bearer(other.token))
      .send({});

    expect(get.status).toBe(404);
    expect(cancel.status).toBe(404);
  });
});

describe("UPI payments", () => {
  async function upiOrder() {
    const ctx = await customer();
    const order = await ctx.place(
      orderBody(ctx.addressId, String(ctx.shop.slot._id), [ctx.shop.salt1kg()], {
        paymentMethod: "upi",
      }),
    );
    const pay = (utr: string, orderId = order.body.id as string) =>
      api().post(`/orders/${orderId}/payment`).set(bearer(ctx.user.token)).send({ utr });
    return { ...ctx, order, pay };
  }

  test("an unpaid UPI order has a payment link with the amount", async () => {
    const { order } = await upiOrder();

    expect(order.body.upiLink).toBe(
      `upi://pay?pa=ankitmart%40okaxis&pn=AnkitMart&am=48.00&cu=INR&tn=Order+${order.body.orderNo}`,
    );
  });

  test("the UTR can be sent once", async () => {
    const { pay } = await upiOrder();

    const first = await pay("123456789012");
    const second = await pay("123456789013");

    expect(first.status).toBe(200);
    expect(first.body.payment).toMatchObject({ status: "submitted", utr: "123456789012" });
    expect(first.body.upiLink).toBeUndefined();
    expect(second.status).toBe(409);
  });

  test("one UTR can't pay for two orders", async () => {
    const { pay, shop, addressId, place } = await upiOrder();
    const another = await place(
      orderBody(addressId, String(shop.slot._id), [shop.salt1kg()], { paymentMethod: "upi" }),
    );

    expect((await pay("555555555555")).status).toBe(200);
    const reused = await pay("555555555555", another.body.id);

    expect(reused.status).toBe(409);
    expect(reused.body.error.code).toBe("UTR_ALREADY_USED");
  });

  test("a wrong UTR format is refused", async () => {
    const { pay } = await upiOrder();
    const res = await pay("12345");

    expect(res.status).toBe(400);
    expect(res.body.error.issues[0].path).toBe("utr");
  });

  test("cancelling after paying marks a refund; rejecting the payment drops it", async () => {
    const { pay, order, user } = await upiOrder();
    const admin = await loginAdmin();
    await pay("111122223333");

    const cancelled = await api()
      .post(`/orders/${order.body.id}/cancel`)
      .set(bearer(user.token))
      .send({ reason: "Ordered by mistake" });
    expect(cancelled.body.payment.refund).toEqual({ status: "pending" });

    const refunds = await api().get("/admin/refunds").set(bearer(admin.token));
    expect(refunds.body.items.map((o: { id: string }) => o.id)).toEqual([order.body.id]);

    const rejected = await api()
      .post(`/admin/orders/${order.body.id}/payment/reject`)
      .set(bearer(admin.token));
    expect(rejected.body.payment.status).toBe("rejected");
    expect(rejected.body.payment.refund).toBeUndefined();
  });

  test("the admin marks a refund as sent", async () => {
    const { pay, order, user } = await upiOrder();
    const admin = await loginAdmin();
    await pay("111122224444");
    await api().post(`/admin/orders/${order.body.id}/payment/verify`).set(bearer(admin.token));
    await api().post(`/orders/${order.body.id}/cancel`).set(bearer(user.token)).send({});

    const done = await api()
      .post(`/admin/orders/${order.body.id}/refund`)
      .set(bearer(admin.token))
      .send({ note: "Sent by PhonePe" });
    const again = await api()
      .post(`/admin/orders/${order.body.id}/refund`)
      .set(bearer(admin.token))
      .send({});

    expect(done.body.payment.refund).toMatchObject({ status: "done", note: "Sent by PhonePe" });
    expect(again.status).toBe(409);
  });
});

describe("admin order flow", () => {
  test("moves forward only, and delivery needs the money accounted for", async () => {
    const { shop, addressId, place } = await customer();
    const admin = await loginAdmin();
    const order = await place(orderBody(addressId, String(shop.slot._id), [shop.salt1kg()]));
    const setStatus = (status: string) =>
      api()
        .patch(`/admin/orders/${order.body.id}/status`)
        .set(bearer(admin.token))
        .send({ status });
    const deliver = (body: object) =>
      api().post(`/admin/orders/${order.body.id}/deliver`).set(bearer(admin.token)).send(body);

    expect((await setStatus("out_for_delivery")).body.status).toBe("out_for_delivery");
    expect((await setStatus("confirmed")).status).toBe(409);
    expect((await deliver({})).status).toBe(400);

    const delivered = await deliver({ collectedVia: "cash" });
    expect(delivered.body.status).toBe("delivered");
    expect(delivered.body.payment).toMatchObject({ status: "collected", collectedVia: "cash" });
    expect(delivered.body.customer.phone).toBe("+919876543210");
    expect((await setStatus("cancelled")).status).toBe(400); // no reason given
  });

  test("an admin cancel puts stock back", async () => {
    const { shop, addressId, place } = await customer();
    const admin = await loginAdmin();
    const order = await place(orderBody(addressId, String(shop.slot._id), [shop.rice1kg(5)]));

    const res = await api()
      .patch(`/admin/orders/${order.body.id}/status`)
      .set(bearer(admin.token))
      .send({ status: "cancelled", reason: "Customer asked by phone" });

    expect(res.body.status).toBe("cancelled");
    expect(res.body.cancelReason).toBe("Customer asked by phone");
    expect(await stockOf(shop.rice._id)).toBe(10);
  });

  test("today's deliveries list Express first", async () => {
    const { shop, addressId, place } = await customer();
    const admin = await loginAdmin();
    const slotOrder = await place(orderBody(addressId, String(shop.slot._id), [shop.salt1kg()]));
    // Make the slot order due today, as if it was placed yesterday for today.
    await Order.updateOne({ _id: slotOrder.body.id }, { $set: { deliveryDate: "2000-01-01" } });
    const express = await place(
      orderBody(addressId, String(shop.slot._id), [shop.salt1kg()], {
        delivery: { type: "express" },
      }),
    );

    const res = await api().get("/admin/deliveries/today").set(bearer(admin.token));

    expect(res.body.items.map((o: { id: string }) => o.id)).toEqual([
      express.body.id,
      slotOrder.body.id,
    ]);
  });

  test("the admin is notified of new orders, and can dismiss notices", async () => {
    const { shop, addressId, place } = await customer();
    const admin = await loginAdmin();
    const order = await place(orderBody(addressId, String(shop.slot._id), [shop.salt1kg()]));

    const list = await api().get("/admin/notifications").set(bearer(admin.token));
    expect(list.body.items).toEqual([
      expect.objectContaining({
        type: "new_order",
        orderId: order.body.id,
        message: `New order ${order.body.orderNo}`,
      }),
    ]);

    await api().delete(`/admin/notifications/${list.body.items[0].id}`).set(bearer(admin.token));
    const after = await api().get("/admin/notifications").set(bearer(admin.token));
    expect(after.body.items).toEqual([]);
  });

  test("a sent UTR and a customer's cancel are noticed too, and Remove all clears the list", async () => {
    const { shop, user, addressId, place } = await customer();
    const admin = await loginAdmin();
    const order = await place(
      orderBody(addressId, String(shop.slot._id), [shop.salt1kg()], { paymentMethod: "upi" }),
    );
    await api()
      .post(`/orders/${order.body.id}/payment`)
      .set(bearer(user.token))
      .send({ utr: "123412341234" });
    await api().post(`/orders/${order.body.id}/cancel`).set(bearer(user.token)).send({});
    const notices = async () =>
      (await api().get("/admin/notifications").set(bearer(admin.token))).body.items.map(
        (n: { type: string }) => n.type,
      );

    expect(await notices()).toEqual(["customer_cancelled", "utr_submitted", "new_order"]);
    await api().delete("/admin/notifications").set(bearer(admin.token));
    expect(await notices()).toEqual([]);
  });
});

describe("the admin's order list", () => {
  test("filters by status and delivery date, and says who ordered", async () => {
    const { shop, addressId, place } = await customer();
    const admin = await loginAdmin();
    const slotId = String(shop.slot._id);
    const first = await place(orderBody(addressId, slotId, [shop.salt1kg()]));
    const second = await place(
      orderBody(addressId, slotId, [shop.salt1kg()], { delivery: { type: "express" } }),
    );
    await api()
      .patch(`/admin/orders/${first.body.id}/status`)
      .set(bearer(admin.token))
      .send({ status: "confirmed" });
    const ids = async (query: string) =>
      (await api().get(`/admin/orders${query}`).set(bearer(admin.token))).body.items.map(
        (o: { id: string }) => o.id,
      );

    expect(await ids("")).toEqual([second.body.id, first.body.id]);
    expect(await ids("?status=confirmed")).toEqual([first.body.id]);
    expect(await ids(`?date=${istDate()}`)).toEqual([second.body.id]);
    const one = await api().get(`/admin/orders/${first.body.id}`).set(bearer(admin.token));
    expect(one.body.customer).toMatchObject({ name: "Asha Rao", phone: "+919876543210" });
  });
});

describe("tracking", () => {
  test("shows the admin's position only while the order is out for delivery", async () => {
    const { shop, user, addressId, place } = await customer();
    const admin = await loginAdmin();
    const order = await place(orderBody(addressId, String(shop.slot._id), [shop.salt1kg()]));
    const track = () => api().get(`/orders/${order.body.id}/tracking`).set(bearer(user.token));

    expect((await track()).status).toBe(409);

    const idle = await api()
      .post("/admin/location")
      .set(bearer(admin.token))
      .send({ lat: 18.93, lng: 72.83 });
    expect(idle.body).toEqual({ keepSharing: false });

    await api()
      .patch(`/admin/orders/${order.body.id}/status`)
      .set(bearer(admin.token))
      .send({ status: "out_for_delivery" });
    const sharing = await api()
      .post("/admin/location")
      .set(bearer(admin.token))
      .send({ lat: 18.931, lng: 72.831 });
    expect(sharing.body).toEqual({ keepSharing: true });

    const res = await track();
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      sharing: true,
      location: { lat: 18.931, lng: 72.831 },
      destination: { lat: 18.94, lng: 72.82 },
    });

    await api().delete("/admin/location").set(bearer(admin.token));
    expect((await track()).body).toMatchObject({ sharing: false, location: null });
  });
});

test("an order in another pincode is listed for that customer only", async () => {
  const shop = await seedShop();
  const user = await loginUser();
  const addressId = await addAddress(user.token, OTHER_PINCODE);
  await api()
    .post("/orders")
    .set(bearer(user.token))
    .send(orderBody(addressId, String(shop.slot._id), [shop.sugar1kg()]));
  const other = await loginUser("+919822222222");

  const mine = await api().get("/orders").set(bearer(user.token));
  const theirs = await api().get("/orders").set(bearer(other.token));

  expect(mine.body).toMatchObject({ total: 1, hasMore: false });
  expect(theirs.body).toMatchObject({ total: 0, items: [] });
});
