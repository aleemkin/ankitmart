import type { QueryFilter, Types } from "mongoose";
import {
  type AdminOrderQuery,
  type AdminStatusBody,
  type CollectedVia,
  OPEN_STATUSES,
  type OrderStatus,
  UPI_SENT,
} from "#shared";
import { invalidField, notFound, refused } from "../../lib/errors.ts";
import { escapeRegex, phoneDigits } from "../../lib/mongo.ts";
import { findPage, type Paged } from "../../lib/pagination.ts";
import { istDate } from "../../lib/time.ts";
import { type CustomerEvent, notifyCustomer } from "../notifications/notifications.service.ts";
import { User } from "../users/user.model.ts";
import { matchesPerson } from "../users/users.admin.service.ts";
import { Order, type OrderDoc } from "./order.model.ts";
import { cancelOrder } from "./orders.service.ts";

const invalid = (message: string) => refused("INVALID_STATE", message);

export async function getOrder(id: Types.ObjectId): Promise<OrderDoc> {
  const order = await Order.findById(id).lean();
  if (!order) throw notFound("Order");
  return order;
}

/**
 * What a caller can say about their order: the start of its number, with or without "AM-", or the
 * name or phone of the customer or of the person it goes to.
 */
async function matchesOrder(q: string): Promise<QueryFilter<OrderDoc>[]> {
  // "AM" is taken off only as the start of an order number, not of a name such as "Amar".
  const orderNo = escapeRegex(q.replace(/^am([-\s]+|(?=\w{6}$))/i, "").replace(/\s+/g, ""));
  const digits = phoneDigits(q);
  const customers = await User.distinct("_id", { $or: matchesPerson(q) });
  return [
    { orderNo: { $regex: `^AM-${orderNo}`, $options: "i" } },
    { "address.name": { $regex: escapeRegex(q), $options: "i" } },
    ...(digits ? [{ "address.phone": { $regex: digits } }] : []),
    { userId: { $in: customers } },
  ];
}

export async function listOrders(query: AdminOrderQuery): Promise<Paged<OrderDoc>> {
  const filter: QueryFilter<OrderDoc> = {};
  if (query.status) filter.status = query.status;
  if (query.date) filter.deliveryDate = query.date;
  if (query.q) filter.$or = await matchesOrder(query.q);
  return findPage(Order.find(filter).sort({ createdAt: -1 }), query.page);
}

/**
 * What to deliver today: open orders due today, and any left over from earlier days.
 * Express orders come first, then the rest by slot time.
 */
export async function todaysDeliveries(): Promise<OrderDoc[]> {
  const orders = await Order.find({
    status: { $in: OPEN_STATUSES },
    deliveryDate: { $lte: istDate() },
  })
    .sort({ createdAt: 1 })
    .limit(500)
    .lean();
  const rank = (o: OrderDoc) =>
    o.delivery.type === "express" ? "" : `${o.deliveryDate} ${o.delivery.slot?.startTime ?? ""}`;
  return orders.sort((a, b) => rank(a).localeCompare(rank(b)));
}

// Each status can be reached only from the ones before it, so an order never goes backwards.
const REACHABLE_FROM: Record<"confirmed" | "packed" | "out_for_delivery", OrderStatus[]> = {
  confirmed: ["placed"],
  packed: ["placed", "confirmed"],
  out_for_delivery: ["placed", "confirmed", "packed"],
};

export async function changeStatus(id: Types.ObjectId, body: AdminStatusBody): Promise<OrderDoc> {
  if (body.status === "cancelled") return cancelOrder({ _id: id }, "admin", body.reason);

  const next = body.status;
  const order = await Order.findOneAndUpdate(
    { _id: id, status: { $in: REACHABLE_FROM[next] } },
    {
      $set: { status: next },
      $push: { statusHistory: { status: next, at: new Date(), by: "admin" } },
    },
    { returnDocument: "after", lean: true },
  );
  if (!order) {
    const current = await getOrder(id);
    throw invalid(
      current.status === next
        ? "The order already has this status."
        : current.status === "cancelled"
          ? "This order was cancelled."
          : `The order is ${current.status.replaceAll("_", " ")}, so it can't go back to ${next.replaceAll("_", " ")}.`,
    );
  }
  await notifyCustomer(order, next);
  return order;
}

/**
 * Marks the order delivered. The money must be accounted for: how it was collected at the door
 * (cash, or UPI scanned at the door), or a UTR the customer sent. A UTR the admin hasn't checked
 * yet stays "submitted", unless the admin collected the money at the door instead.
 */
export async function markDelivered(
  id: Types.ObjectId,
  collectedVia: CollectedVia | undefined,
): Promise<OrderDoc> {
  const { payment } = await getOrder(id);
  if (!UPI_SENT.includes(payment.status) && !collectedVia) {
    throw invalidField("collectedVia", "Choose how the money was collected");
  }
  const collected = collectedVia && payment.status !== "verified";

  const order = await Order.findOneAndUpdate(
    // The same payment status as above, so a check made at the same moment isn't overwritten.
    { _id: id, status: { $in: OPEN_STATUSES }, "payment.status": payment.status },
    {
      $set: {
        status: "delivered",
        ...(collected && { "payment.status": "collected", "payment.collectedVia": collectedVia }),
      },
      $push: { statusHistory: { status: "delivered", at: new Date(), by: "admin" } },
    },
    { returnDocument: "after", lean: true },
  );
  if (!order) {
    const { status } = await getOrder(id);
    throw invalid(
      OPEN_STATUSES.includes(status)
        ? "The payment was just updated. Please check it and try again."
        : `The order is already ${status}.`,
    );
  }
  await notifyCustomer(order, "delivered");
  return order;
}

// ── UPI payments and refunds ─────────────────────────────────────────────────────────────────

async function updatePayment(
  id: Types.ObjectId,
  filter: QueryFilter<OrderDoc>,
  update: Record<string, unknown>,
  event: CustomerEvent | undefined,
  notPossible: string,
): Promise<OrderDoc> {
  const order = await Order.findOneAndUpdate({ _id: id, ...filter }, update, {
    returnDocument: "after",
    lean: true,
  });
  if (!order) {
    await getOrder(id); // 404 if it doesn't exist
    throw invalid(notPossible);
  }
  if (event) await notifyCustomer(order, event);
  return order;
}

/** The admin found the money in the shop's account. */
export const verifyPayment = (id: Types.ObjectId) =>
  updatePayment(
    id,
    { "payment.method": "upi", "payment.status": "submitted" },
    { $set: { "payment.status": "verified" } },
    "payment_verified",
    "There's no UPI payment waiting to be checked on this order.",
  );

/**
 * The admin didn't find the money. If the order was already cancelled, no refund is due, so
 * the pending refund is dropped. A refund that was sent stays on record.
 */
export const rejectPayment = (id: Types.ObjectId) =>
  updatePayment(
    id,
    {
      "payment.method": "upi",
      "payment.status": "submitted",
      "payment.refund.status": { $ne: "done" },
    },
    { $set: { "payment.status": "rejected" }, $unset: { "payment.refund": "" } },
    "payment_rejected",
    "There's no UPI payment waiting to be checked on this order.",
  );

/** The UTR was rejected after the order was delivered, and the customer has paid since. */
export const collectPayment = (id: Types.ObjectId, collectedVia: CollectedVia) =>
  updatePayment(
    id,
    { status: "delivered", "payment.status": "rejected" },
    { $set: { "payment.status": "collected", "payment.collectedVia": collectedVia } },
    undefined,
    "There's no money to collect for this order.",
  );

/** Cancelled orders whose UPI payment the admin still has to send back. */
export async function listPendingRefunds(): Promise<OrderDoc[]> {
  return Order.find({ "payment.refund.status": "pending" }).sort({ updatedAt: 1 }).lean();
}

export const markRefundDone = (id: Types.ObjectId, note: string | undefined) =>
  updatePayment(
    id,
    { "payment.refund.status": "pending" },
    {
      $set: {
        "payment.refund.status": "done",
        "payment.refund.doneAt": new Date(),
        ...(note && { "payment.refund.note": note }),
      },
    },
    "refund_done",
    "No refund is due on this order.",
  );
