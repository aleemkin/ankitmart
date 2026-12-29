import { beforeEach, describe, expect, test, vi } from "vitest";
import { sendPush } from "../src/lib/firebase.ts";
import { istDate } from "../src/lib/time.ts";
import { clearDoneNotices } from "../src/modules/notifications/notifications.service.ts";
import { Order } from "../src/modules/orders/order.model.ts";
import { api, bearer, customer, loginAdmin, orderBody } from "./helpers.ts";

/** A UPI order for tomorrow, and the admin who gets the notices about it. */
async function upiOrder() {
  const ctx = await customer();
  const admin = await loginAdmin();
  const newOrder = (extra: Parameters<typeof orderBody>[3] = { paymentMethod: "upi" }) =>
    ctx.place(orderBody(ctx.addressId, String(ctx.shop.slot._id), [ctx.shop.salt1kg()], extra));
  const order = (await newOrder()).body as { id: string; orderNo: string };
  const asUser = (action: string, body: object = {}) =>
    api().post(`/orders/${order.id}/${action}`).set(bearer(ctx.user.token)).send(body);
  const act = (action: string, body: object = {}) =>
    api().post(`/admin/orders/${order.id}/${action}`).set(bearer(admin.token)).send(body);
  const setStatus = (status: string, reason?: string) =>
    api()
      .patch(`/admin/orders/${order.id}/status`)
      .set(bearer(admin.token))
      .send({ status, reason });
  const list = async () =>
    (await api().get("/admin/notifications").set(bearer(admin.token))).body.items as {
      id: string;
      type: string;
      message: string;
    }[];
  const types = async () => (await list()).map((n) => n.type);
  return { ...ctx, admin, order, no: order.orderNo, newOrder, asUser, act, setStatus, list, types };
}

describe("the admin's notices", () => {
  test("tell of new orders, and can be dismissed", async () => {
    const { admin, order, no, list } = await upiOrder();

    const [notice] = await list();
    expect(notice).toMatchObject({
      type: "new_order",
      orderId: order.id,
      message: `New order ${no}`,
    });
    await api().delete(`/admin/notifications/${notice?.id}`).set(bearer(admin.token));
    expect(await list()).toEqual([]);
  });

  test("tell of sent UTRs and cancellations, and Remove all clears them", async () => {
    const { admin, no, asUser, list, types } = await upiOrder();
    await asUser("payment", { utr: "123412341234" });
    expect(await types()).toEqual(["utr_submitted", "new_order"]);

    await asUser("cancel");
    expect((await list()).map((n) => n.message)).toEqual([
      `${no} was cancelled by the customer. Check its payment and refund ₹48.`,
      `UPI payment to check for ${no}`,
    ]);
    await api().delete("/admin/notifications").set(bearer(admin.token));
    expect(await types()).toEqual([]);
  });

  test("Remove all keeps the ones that came after the newest one on screen", async () => {
    const { admin, newOrder, list } = await upiOrder();
    await newOrder();
    const onScreen = await list();
    await newOrder();
    const removeUpTo = (id: string) =>
      api().delete(`/admin/notifications?upTo=${id}`).set(bearer(admin.token));

    expect((await removeUpTo("newest")).status).toBe(400);
    expect(await list()).toHaveLength(3);
    expect((await removeUpTo(onScreen[0]?.id ?? "")).status).toBe(200);
    const left = await list();
    expect(left).toHaveLength(1);
    expect(onScreen.map((n) => n.id)).not.toContain(left[0]?.id);
  });

  test("of a new order goes away once the admin has taken it on", async () => {
    const { newOrder, setStatus, list } = await upiOrder();
    const other = (await newOrder()).body.orderNo;
    await setStatus("confirmed");
    expect((await list()).map((n) => n.message)).toEqual([`New order ${other}`]);
  });

  test.each([
    ["payment/verify", {}],
    ["payment/reject", {}],
    ["deliver", { collectedVia: "cash" }],
  ])("of a UTR goes away once there's nothing left to check: %s", async (action, body) => {
    const { asUser, act, types } = await upiOrder();
    await asUser("payment", { utr: "123412341234" });
    expect((await act(action, body)).status).toBe(200);
    expect(await types()).not.toContain("utr_submitted");
  });

  test("of a UTR stays after an unchecked order is delivered", async () => {
    const { asUser, act, types } = await upiOrder();
    await asUser("payment", { utr: "123412341234" });
    await act("deliver");
    expect(await types()).toEqual(["utr_submitted"]);
  });

  test("of a cancellation stays, but asks for the refund only until it's sent", async () => {
    const { no, asUser, act, list } = await upiOrder();
    await asUser("payment", { utr: "123412341234" });
    await asUser("cancel");
    await act("refund");
    expect((await list()).map((n) => n.message)).toEqual([`${no} was cancelled by the customer`]);
  });

  test("of a UTR sent after the cancellation says that it's a refund", async () => {
    const { no, asUser, setStatus, list } = await upiOrder();
    await setStatus("cancelled", "Out of stock");
    expect(await list()).toEqual([]);
    await asUser("payment", { utr: "123412341234" });
    expect((await list()).map((n) => n.message)).toEqual([
      `UPI payment to check for ${no}. The order was cancelled, so refund ₹48 if it arrived.`,
    ]);
  });
});

test("clearing notices leaves one that came after the change", async () => {
  const { order, asUser, setStatus, list } = await upiOrder();
  await setStatus("cancelled", "Out of stock");
  const cancelled = await Order.findById(order.id).orFail().lean();
  await asUser("payment", { utr: "123412341234" });
  const sent = await list();

  await clearDoneNotices(cancelled);
  expect(sent.map((n) => n.type)).toEqual(["utr_submitted"]);
  expect(await list()).toEqual(sent);
});

describe("push messages", () => {
  beforeEach(() => vi.mocked(sendPush).mockClear());
  /** What was sent to this phone since the last look: [title, body, tag]. */
  const sentTo = (token: string) => {
    const calls = vi.mocked(sendPush).mock.calls.filter(([tokens]) => tokens.includes(token));
    vi.mocked(sendPush).mockClear();
    return calls.map(([, message]) => [message.title, message.body, message.tag]);
  };
  async function withPhones() {
    const ctx = await upiOrder();
    const save = (path: string, token: string, as: string) =>
      api().post(path).set(bearer(as)).send({ token });
    await save("/me/fcm-token", "customer-phone", ctx.user.token);
    await save("/admin/fcm-token", "admin-phone", ctx.admin.token);
    return ctx;
  }

  test("the admin's says when a new order is due, and how much it is", async () => {
    const { newOrder } = await withPhones();
    const tomorrow = (await newOrder()).body.orderNo;
    expect(sentTo("admin-phone")).toEqual([
      ["New order for tomorrow", `New order ${tomorrow}: tomorrow 5–7 PM, ₹48`, undefined],
    ]);
    const express = (await newOrder({ delivery: { type: "express" } })).body.orderNo;
    expect(sentTo("admin-phone")).toEqual([
      ["New Express order", `New order ${express}: Express, ₹78`, undefined],
    ]);
  });

  test("a cancellation says why, and what happens to the money", async () => {
    const { no, order, setStatus, asUser, act } = await withPhones();
    const [status, payment] = [`${order.id}-status`, `${order.id}-payment`];
    await asUser("payment", { utr: "123412341234" });
    await setStatus("cancelled", "Out of stock.");
    expect(sentTo("customer-phone")).toEqual([
      [
        "Order cancelled",
        `The shop cancelled your order ${no}: Out of stock. Once we find your payment, we'll send it back.`,
        status,
      ],
    ]);
    await act("payment/verify");
    expect(sentTo("customer-phone")).toEqual([
      [
        "Payment found",
        `We found your UPI payment for ${no}. We'll send it back to you, because the order was cancelled.`,
        payment,
      ],
    ]);
    await act("refund");
    expect(sentTo("customer-phone")).toEqual([
      ["Refund sent", `We've sent your refund for ${no}.`, payment],
    ]);
  });

  test("a cancelled order that was already paid promises the money back", async () => {
    const { no, setStatus, asUser, act } = await withPhones();
    await asUser("payment", { utr: "123412341234" });
    await act("payment/verify");
    expect(sentTo("customer-phone")[0]?.[0]).toBe("Payment received");
    await setStatus("cancelled", "Out of stock");
    expect(sentTo("customer-phone")[0]?.[1]).toBe(
      `The shop cancelled your order ${no}: Out of stock. We'll send your payment back.`,
    );
  });

  test("a cancelled order without a payment only says why", async () => {
    const { no, setStatus } = await withPhones();
    await setStatus("cancelled", "Out of stock");
    expect(sentTo("customer-phone")[0]?.[1]).toBe(
      `The shop cancelled your order ${no}: Out of stock.`,
    );
  });
});

test("an order placed for later today is announced as due today", async () => {
  const { newOrderPush } = await import("../src/modules/notifications/messages.ts");
  const text = newOrderPush({
    orderNo: "AM-7K3F9Q",
    createdAt: new Date(),
    deliveryDate: istDate(),
    delivery: { type: "slot", slot: { date: istDate(), label: "5–7 PM", startTime: "17:00" } },
    amounts: { total: 24000 },
  } as Parameters<typeof newOrderPush>[0]);
  expect(text).toEqual({
    title: "New order for today",
    body: "New order AM-7K3F9Q: today 5–7 PM, ₹240",
  });
});
