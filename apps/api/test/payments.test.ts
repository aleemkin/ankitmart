import { describe, expect, test } from "vitest";
import { addAddress, api, bearer, customer, loginAdmin, loginUser, orderBody } from "./helpers.ts";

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
      `upi://pay?pa=ankitmart%40okaxis&pn=AnkitMart&am=48.00&cu=INR&tn=${order.body.orderNo}`,
    );
  });

  test("a shop name with a space is written the way UPI apps read it", async () => {
    const { order } = await upiOrder({ shopName: "Ankit Mart" });

    expect(order.body.upiLink).toContain("&pn=Ankit%20Mart&");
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

  test("a UTR sent for the wrong order says which one, but only to its own customer", async () => {
    const { pay, order, shop, addressId, place } = await upiOrder();
    const upi = { paymentMethod: "upi" } as const;
    const another = await place(orderBody(addressId, String(shop.slot._id), [shop.salt1kg()], upi));
    await pay("555555555555");

    expect((await pay("555555555555", another.body.id)).body.error.message).toBe(
      `You already sent this UTR for your order ${order.body.orderNo}. If you paid for this order instead, please call the shop and tell them both order numbers.`,
    );

    const other = await loginUser("+919811111111");
    const theirs = await api()
      .post("/orders")
      .set(bearer(other.token))
      .send(orderBody(await addAddress(other.token), String(shop.slot._id), [shop.salt1kg()], upi));
    const refused = await api()
      .post(`/orders/${theirs.body.id}/payment`)
      .set(bearer(other.token))
      .send({ utr: "555555555555" });
    expect(refused.body.error.message).toBe(
      "This UTR was already used for another order. If that's a mistake, please call the shop.",
    );
  });

  test("a UTR sent after paying at the door is refused, and says what to do", async () => {
    const { pay, act } = await upiOrder();
    await act("deliver", { collectedVia: "cash" });

    const late = await pay("123456789012");
    expect(late.status).toBe(409);
    expect(late.body.error.message).toBe(
      "This order was already paid when it was delivered, so your UTR number wasn't saved. If you also paid by UPI, please call the shop to get it back.",
    );
  });

  test("a UTR can be sent once after the order was cancelled, and is then a refund", async () => {
    const { pay, order, user, admin, act } = await upiOrder();
    const cancelled = await api()
      .patch(`/admin/orders/${order.body.id}/status`)
      .set(bearer(admin.token))
      .send({ status: "cancelled", reason: "Out of stock" });
    expect(cancelled.body.payment.refund).toBeUndefined();

    const sent = await pay("121212121212");
    expect(sent.status).toBe(200);
    expect(sent.body.status).toBe("cancelled");
    expect(sent.body.payment).toEqual({
      method: "upi",
      status: "submitted",
      utr: "121212121212",
      refund: { status: "pending" },
    });
    const refunds = await api().get("/admin/refunds").set(bearer(admin.token));
    expect(refunds.body.items.map((o: { id: string }) => o.id)).toEqual([order.body.id]);
    // The account stays until the money is sorted out.
    expect((await api().get("/me/deletion").set(bearer(user.token))).body.allowed).toBe(false);

    expect((await pay("131313131313")).body.error.message).toBe(
      "The payment for this order was already sent.",
    );
    await act("payment/reject");
    expect((await pay("131313131313")).status).toBe(409);
  });

  test("a UTR sent while the shop cancels is never lost", async () => {
    const { pay, order, admin } = await upiOrder();
    const cancel = api()
      .patch(`/admin/orders/${order.body.id}/status`)
      .set(bearer(admin.token))
      .send({ status: "cancelled", reason: "Out of stock" });

    const results = await Promise.all([pay("141414141414"), cancel]);

    expect(results.map((r) => r.status)).toEqual([200, 200]);
    const after = await api().get(`/admin/orders/${order.body.id}`).set(bearer(admin.token));
    expect(after.body).toMatchObject({
      status: "cancelled",
      payment: { status: "submitted", utr: "141414141414", refund: { status: "pending" } },
    });
  });

  test("money found after all can be marked as received", async () => {
    const { pay, act } = await upiOrder();
    await pay("151515151515");
    await act("payment/reject");

    const found = await act("payment/verify");
    expect(found.body.payment).toEqual({ method: "upi", status: "verified", utr: "151515151515" });
    expect((await act("payment/verify")).status).toBe(409);
    expect((await act("payment/reject")).status).toBe(409);
  });

  test("money found for a cancelled order becomes a refund", async () => {
    const { pay, order, user, act } = await upiOrder();
    await pay("161616161616");
    await api().post(`/orders/${order.body.id}/cancel`).set(bearer(user.token)).send({});
    expect((await act("payment/reject")).body.payment.refund).toBeUndefined();
    expect((await act("refund")).status).toBe(409);

    const found = await act("payment/verify");
    expect(found.body.payment).toMatchObject({
      status: "verified",
      refund: { status: "pending" },
    });
    expect((await act("refund")).body.payment.refund.status).toBe("done");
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
    expect(cancelled.body.statusHistory.at(-1)).toMatchObject({
      status: "cancelled",
      by: "customer",
    });

    const refunds = await api().get("/admin/refunds").set(bearer(admin.token));
    expect(refunds.body.items.map((o: { id: string }) => o.id)).toEqual([order.body.id]);

    const rejected = await act("payment/reject");
    expect(rejected.body.payment.status).toBe("rejected");
    expect(rejected.body.payment.refund).toBeUndefined();
  });

  test("a refund is marked as sent once, and stays on record", async () => {
    const { pay, order, user, act } = await upiOrder();
    await pay("111122224444");
    await api().post(`/orders/${order.body.id}/cancel`).set(bearer(user.token)).send({});

    const done = await act("refund", { note: "Sent by PhonePe" });

    expect(done.body.payment.refund).toMatchObject({ status: "done", note: "Sent by PhonePe" });
    expect((await act("refund")).status).toBe(409);
    expect((await act("payment/reject")).status).toBe(409);
    expect((await act("payment/verify")).status).toBe(409);
  });
});

describe("delivering an order with a UTR", () => {
  async function paidOrder() {
    const { shop, user, addressId, place } = await customer();
    const admin = await loginAdmin();
    const order = await place(
      orderBody(addressId, String(shop.slot._id), [shop.salt1kg()], { paymentMethod: "upi" }),
    );
    await api()
      .post(`/orders/${order.body.id}/payment`)
      .set(bearer(user.token))
      .send({ utr: "999988887777" });
    return (action: string, body: object = {}) =>
      api().post(`/admin/orders/${order.body.id}/${action}`).set(bearer(admin.token)).send(body);
  }

  test("an unchecked payment stays to be checked", async () => {
    const act = await paidOrder();
    const delivered = await act("deliver");

    expect(delivered.body.status).toBe("delivered");
    expect(delivered.body.payment.status).toBe("submitted");
    expect((await act("payment/verify")).body.payment.status).toBe("verified");
    // The money arrived, so there is nothing left to collect.
    expect((await act("payment/collect", { collectedVia: "cash" })).status).toBe(409);
  });

  test("money for an unchecked payment can be collected at the door instead", async () => {
    const act = await paidOrder();
    const delivered = await act("deliver", { collectedVia: "cash" });

    expect(delivered.body.payment).toMatchObject({ status: "collected", collectedVia: "cash" });
    expect((await act("payment/reject")).status).toBe(409);
  });

  test("money can't be collected again for a payment that did arrive", async () => {
    const act = await paidOrder();
    await act("payment/verify");

    const twice = await act("deliver", { collectedVia: "cash" });
    expect(twice.status).toBe(409);
    expect(twice.body.error).toMatchObject({
      code: "INVALID_STATE",
      message:
        "This order is already paid by UPI. If you took money at the door, give it back, then mark it delivered.",
    });

    const delivered = await act("deliver");
    expect(delivered.body.status).toBe("delivered");
    expect(delivered.body.payment.status).toBe("verified");
    expect(delivered.body.payment.collectedVia).toBeUndefined();
    const again = await act("deliver", { collectedVia: "cash" });
    expect(again.body.error.message).toBe("The order is already delivered.");
  });

  test("a payment rejected before delivery needs the money collected", async () => {
    const act = await paidOrder();
    await act("payment/reject");

    expect((await act("payment/collect", { collectedVia: "cash" })).status).toBe(409);
    expect((await act("deliver")).status).toBe(400);
    expect((await act("deliver", { collectedVia: "upi" })).body.payment.status).toBe("collected");
  });

  test("a payment rejected after delivery can be collected later", async () => {
    const act = await paidOrder();
    await act("deliver");
    await act("payment/reject");

    const collected = await act("payment/collect", { collectedVia: "upi" });

    expect(collected.body.payment).toMatchObject({ status: "collected", collectedVia: "upi" });
    expect((await act("payment/collect", { collectedVia: "upi" })).status).toBe(409);
    expect((await act("payment/verify")).status).toBe(409);
  });

  test("money of a delivered order can turn up after it was marked as not found", async () => {
    const act = await paidOrder();
    await act("deliver");
    await act("payment/reject");

    expect((await act("payment/verify")).body.payment.status).toBe("verified");
  });
});
