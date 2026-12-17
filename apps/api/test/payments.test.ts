import { describe, expect, test } from "vitest";
import { api, bearer, customer, loginAdmin, orderBody } from "./helpers.ts";

describe("UPI payments", () => {
  async function upiOrder(settings: Parameters<typeof customer>[0] = {}) {
    const ctx = await customer(settings);
    const order = await ctx.place(
      orderBody(ctx.addressId, String(ctx.shop.slot._id), [ctx.shop.salt1kg()], {
        paymentMethod: "upi",
      }),
    );
    const pay = (utr: string, orderId = order.body.id as string) =>
      api().post(`/orders/${orderId}/payment`).set(bearer(ctx.user.token)).send({ utr });
    const admin = await loginAdmin();
    /** An admin action on the order, such as "payment/reject". */
    const act = (action: string, body: object = {}) =>
      api().post(`/admin/orders/${order.body.id}/${action}`).set(bearer(admin.token)).send(body);
    return { ...ctx, order, pay, admin, act };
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
    expect(first.body.payment).toEqual({ method: "upi", status: "submitted", utr: "123456789012" });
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
    const { pay, order, user, admin, act } = await upiOrder();
    await pay("111122223333");

    const cancelled = await api()
      .post(`/orders/${order.body.id}/cancel`)
      .set(bearer(user.token))
      .send({ reason: "Ordered by mistake" });
    expect(cancelled.body.payment.refund).toEqual({ status: "pending" });

    const refunds = await api().get("/admin/refunds").set(bearer(admin.token));
    expect(refunds.body.items.map((o: { id: string }) => o.id)).toEqual([order.body.id]);

    const rejected = await act("payment/reject");
    expect(rejected.body.payment.status).toBe("rejected");
    expect(rejected.body.payment.refund).toBeUndefined();
  });

  test("a refund is marked as sent once", async () => {
    const { pay, order, user, act } = await upiOrder();
    await pay("111122224444");
    await api().post(`/orders/${order.body.id}/cancel`).set(bearer(user.token)).send({});

    const done = await act("refund", { note: "Sent by PhonePe" });

    expect(done.body.payment.refund).toMatchObject({ status: "done", note: "Sent by PhonePe" });
    expect((await act("refund")).status).toBe(409);
  });
});
