import { describe, expect, test } from "vitest";
import { addDays, istDate } from "../src/lib/time.ts";
import { Order } from "../src/modules/orders/order.model.ts";
import { User } from "../src/modules/users/user.model.ts";
import { api, bearer, customer, loginAdmin, orderBody } from "./helpers.ts";

/** A customer who orders for tomorrow by UPI, and the admin's view of those orders. */
async function shopWithOrders() {
  const ctx = await customer();
  const admin = await loginAdmin();
  const order = async (extra: Parameters<typeof orderBody>[3] = { paymentMethod: "upi" }) =>
    (
      await ctx.place(
        orderBody(ctx.addressId, String(ctx.shop.slot._id), [ctx.shop.salt1kg()], extra),
      )
    ).body.id as string;
  const pay = (id: string, utr: string) =>
    api().post(`/orders/${id}/payment`).set(bearer(ctx.user.token)).send({ utr });
  const act = (id: string, action: string, body: object = {}) =>
    api().post(`/admin/orders/${id}/${action}`).set(bearer(admin.token)).send(body);
  const get = (path: string) => api().get(path).set(bearer(admin.token));
  const ids = async (path: string) =>
    (await get(path)).body.items.map((o: { id: string }) => o.id) as string[];
  return { ...ctx, admin, order, pay, act, get, ids };
}

describe("UPI payments to settle after the delivery", () => {
  test("lists delivered orders whose UTR is unchecked or wasn't found, oldest first", async () => {
    const { user, order, pay, act, ids } = await shopWithOrders();
    const [unchecked, notFound, open, paid] = [
      await order(),
      await order(),
      await order(),
      await order(),
    ];
    for (const [i, id] of [unchecked, notFound, open, paid].entries()) {
      await pay(id, `10000000000${i}`);
    }
    for (const id of [paid, notFound, unchecked]) await act(id, "deliver");
    await act(paid, "payment/verify");
    await act(notFound, "payment/reject");
    const unsettled = () => ids("/admin/payments/unsettled");

    expect(await unsettled()).toEqual([unchecked, notFound]);
    await act(unchecked, "payment/verify");
    await act(notFound, "payment/collect", { collectedVia: "cash" });
    expect(await unsettled()).toEqual([]);

    const asCustomer = await api().get("/admin/payments/unsettled").set(bearer(user.token));
    expect(asCustomer.status).toBeGreaterThanOrEqual(401);
    expect(asCustomer.body.items).toBeUndefined();
  });

  test("leaves out customers who deleted their account", async () => {
    const { order, pay, act, ids } = await shopWithOrders();
    const id = await order();
    await pay(id, "100000000000");
    await act(id, "deliver");
    await act(id, "payment/reject");
    expect(await ids("/admin/payments/unsettled")).toEqual([id]);

    await Order.updateOne({ _id: id }, { $set: { userId: null } });
    expect(await ids("/admin/payments/unsettled")).toEqual([]);
  });
});

test("today's deliveries also say how many orders are due tomorrow", async () => {
  const { user, order, get } = await shopWithOrders();
  const today = await order({ delivery: { type: "express" } });
  await order();
  const cancelled = await order();
  await api().post(`/orders/${cancelled}/cancel`).set(bearer(user.token)).send({});

  const { body } = await get("/admin/deliveries/today");
  expect(body.items.map((o: { id: string }) => o.id)).toEqual([today]);
  expect(body.tomorrow).toBe(1);
});

test("deliveredOn finds what was delivered that day, whatever day it was due", async () => {
  const { order, act, ids } = await shopWithOrders();
  const [dueTomorrow, dueToday, open] = [
    await order(),
    await order({ delivery: { type: "express" } }),
    await order({ delivery: { type: "express" } }),
  ];
  for (const id of [dueTomorrow, dueToday]) await act(id, "deliver", { collectedVia: "cash" });
  const [today, yesterday] = [istDate(), addDays(istDate(), -1)];
  // Delivered yesterday at 23:59 in India, which is still 18:29 UTC.
  await Order.updateOne(
    { _id: dueToday, "statusHistory.status": "delivered" },
    { $set: { "statusHistory.$.at": new Date(`${yesterday}T23:59:00+05:30`) } },
  );

  expect(await ids(`/admin/orders?deliveredOn=${today}`)).toEqual([dueTomorrow]);
  expect(await ids(`/admin/orders?status=delivered&deliveredOn=${yesterday}`)).toEqual([dueToday]);
  // By the day it was due, as before.
  expect(await ids(`/admin/orders?date=${today}`)).toEqual([open, dueToday]);
});

test("an order is found by the UTR of its payment", async () => {
  const { order, pay, ids } = await shopWithOrders();
  const id = await order();
  await order();
  await pay(id, "341625613129");

  expect(await ids("/admin/orders?q=341625613129")).toEqual([id]);
  expect(await ids("/admin/orders?q=3416%202561%203129")).toEqual([id]);
  // Only a whole UTR: a part of one could be anything.
  expect(await ids("/admin/orders?q=341625")).toEqual([]);
  // 12 digits can also be a phone number with its 91.
  expect(await ids("/admin/orders?q=919876543210")).toHaveLength(2);
});

test("the admin sees that an order's customer is blocked", async () => {
  const { user, order, get } = await shopWithOrders();
  const id = await order();
  const isBlocked = async () => (await get(`/admin/orders/${id}`)).body.customer.isBlocked;

  expect(await isBlocked()).toBe(false);
  await User.updateOne({ _id: user.userId }, { $set: { isBlocked: true } });
  expect(await isBlocked()).toBe(true);
  await Order.updateOne({ _id: id }, { $set: { userId: null } });
  expect(await isBlocked()).toBe(false);
});
