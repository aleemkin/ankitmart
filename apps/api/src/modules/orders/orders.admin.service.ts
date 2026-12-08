import type { QueryFilter, Types } from "mongoose";
import type { AdminStatusBody, CollectedVia, OrderStatus } from "#shared";
import { AppError, notFound } from "../../lib/errors.ts";
import { type Paged, paged, pageWindow } from "../../lib/pagination.ts";
import { istDate } from "../../lib/time.ts";
import { type CustomerEvent, notifyCustomer } from "../admin/notifications.service.ts";
import { Order, type OrderDoc } from "./order.model.ts";
import { cancelOrder } from "./orders.service.ts";

const invalid = (message: string) => new AppError(409, "INVALID_STATE", message);
const OPEN: OrderStatus[] = ["placed", "confirmed", "packed", "out_for_delivery"];

export async function getOrder(id: Types.ObjectId): Promise<OrderDoc> {
  const order = await Order.findById(id).lean();
  if (!order) throw notFound("Order");
  return order;
}

export async function listOrders(query: {
  page: number;
  status?: OrderStatus | undefined;
  date?: string | undefined;
}): Promise<Paged<OrderDoc>> {
  const filter: QueryFilter<OrderDoc> = {};
  if (query.status) filter.status = query.status;
  if (query.date) filter.deliveryDate = query.date;
  const { skip, limit } = pageWindow(query.page);
  const [items, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Order.countDocuments(filter),
  ]);
  return paged(items, query.page, total);
}

/**
 * What to deliver today: open orders due today, and any left over from earlier days.
 * Express orders come first, then the rest by slot time.
 */
export async function todaysDeliveries(): Promise<OrderDoc[]> {
  const orders = await Order.find({ status: { $in: OPEN }, deliveryDate: { $lte: istDate() } })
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
        : `The order is ${current.status.replaceAll("_", " ")}, so it can't go back to ${next.replaceAll("_", " ")}.`,
    );
  }
  await notifyCustomer(order, next);
  return order;
}

/**
 * Marks the order delivered. The money must be accounted for: a UPI payment already sent, or
 * how it was collected at the door (cash, or UPI scanned at the door).
 */
export async function markDelivered(
  id: Types.ObjectId,
  collectedVia: CollectedVia | undefined,
): Promise<OrderDoc> {
  const current = await getOrder(id);
  const paidOnline =
    current.payment.status === "verified" || current.payment.status === "submitted";
  if (!paidOnline && !collectedVia) {
    throw new AppError(400, "VALIDATION_FAILED", "Choose how the money was collected", [
      { path: "collectedVia", message: "Choose how the money was collected" },
    ]);
  }

  const order = await Order.findOneAndUpdate(
    { _id: id, status: { $in: OPEN } },
    {
      $set: {
        status: "delivered",
        ...(!paidOnline && { "payment.status": "collected", "payment.collectedVia": collectedVia }),
      },
      $push: { statusHistory: { status: "delivered", at: new Date(), by: "admin" } },
    },
    { returnDocument: "after", lean: true },
  );
  if (!order) throw invalid(`The order is already ${current.status}.`);
  await notifyCustomer(order, "delivered");
  return order;
}

// ── UPI payments and refunds ─────────────────────────────────────────────────────────────────

async function updatePayment(
  id: Types.ObjectId,
  filter: QueryFilter<OrderDoc>,
  update: Record<string, unknown>,
  event: CustomerEvent,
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
  await notifyCustomer(order, event);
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
 * the pending refund is dropped.
 */
export const rejectPayment = (id: Types.ObjectId) =>
  updatePayment(
    id,
    { "payment.method": "upi", "payment.status": "submitted" },
    { $set: { "payment.status": "rejected" }, $unset: { "payment.refund": "" } },
    "payment_rejected",
    "There's no UPI payment waiting to be checked on this order.",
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
