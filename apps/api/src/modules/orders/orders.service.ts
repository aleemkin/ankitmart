import type { Types } from "mongoose";
import { CUSTOMER_CANCELLABLE, type ErrorCode, type OrderStatus } from "#shared";
import { AppError, notFound } from "../../lib/errors.ts";
import { inTransaction, isDuplicateKey } from "../../lib/mongo.ts";
import { type Paged, paged, pageWindow } from "../../lib/pagination.ts";
import { notifyAdmin, notifyCustomer } from "../admin/notifications.service.ts";
import { Product } from "../catalog/catalog.models.ts";
import { Order, type OrderDoc, type StatusChangeDoc } from "./order.model.ts";

/** A business rule refused the request. The message is shown to the customer as is. */
export const refused = (code: ErrorCode, message: string) => new AppError(409, code, message);

// ── The customer's orders ────────────────────────────────────────────────────────────────────
export async function listMyOrders(userId: Types.ObjectId, page: number): Promise<Paged<OrderDoc>> {
  const { skip, limit } = pageWindow(page);
  const [items, total] = await Promise.all([
    Order.find({ userId }).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Order.countDocuments({ userId }),
  ]);
  return paged(items, page, total);
}

export async function getMyOrder(
  userId: Types.ObjectId,
  orderId: Types.ObjectId,
): Promise<OrderDoc> {
  const order = await Order.findOne({ _id: orderId, userId }).lean();
  if (!order) throw notFound("Order");
  return order;
}

/**
 * Saves the UPI reference (UTR) the customer submits. Only once per order, while the payment
 * is still pending. One UTR can pay for only one order.
 */
export async function submitUpiPayment(
  userId: Types.ObjectId,
  orderId: Types.ObjectId,
  utr: string,
): Promise<OrderDoc> {
  const order = await getMyOrder(userId, orderId);
  if (order.payment.method !== "upi") {
    throw refused("INVALID_STATE", "This order is paid on delivery.");
  }
  if (order.payment.status !== "pending" || order.status === "cancelled") {
    throw refused("INVALID_STATE", "The payment for this order was already sent.");
  }

  let updated: OrderDoc | null;
  try {
    updated = await Order.findOneAndUpdate(
      {
        _id: orderId,
        userId,
        "payment.method": "upi",
        "payment.status": "pending",
        status: { $ne: "cancelled" },
      },
      { $set: { "payment.status": "submitted", "payment.utr": utr } },
      { returnDocument: "after", lean: true },
    );
  } catch (err) {
    if (isDuplicateKey(err, "payment.utr")) {
      throw refused("UTR_ALREADY_USED", "This UTR was already used for another order.");
    }
    throw err;
  }
  if (!updated) throw refused("INVALID_STATE", "The payment for this order was already sent.");

  await notifyAdmin("utr_submitted", updated);
  return updated;
}

// ── Cancelling ───────────────────────────────────────────────────────────────────────────────
/** Statuses an order can still be cancelled from by the admin. */
const NOT_FINAL: OrderStatus[] = ["placed", "confirmed", "packed", "out_for_delivery"];

/**
 * Cancels the order once, in one transaction: puts its items back in stock and, if the
 * customer sent a UPI payment, marks a refund as due. A second cancel finds nothing to change.
 */
export async function cancelOrder(
  filter: { _id: Types.ObjectId; userId?: Types.ObjectId },
  by: StatusChangeDoc["by"],
  reason: string | undefined,
): Promise<OrderDoc> {
  const allowed = by === "customer" ? CUSTOMER_CANCELLABLE : NOT_FINAL;

  const cancelled = await inTransaction(async (session) => {
    const order = await Order.findOneAndUpdate(
      { ...filter, status: { $in: allowed } },
      {
        $set: { status: "cancelled", ...(reason && { cancelReason: reason }) },
        $push: {
          statusHistory: {
            status: "cancelled",
            at: new Date(),
            by,
            ...(reason && { note: reason }),
          },
        },
      },
      { returnDocument: "after", lean: true, session },
    );
    if (!order) return null;

    for (const item of order.items) {
      await Product.updateOne(
        { _id: item.productId, "variants._id": item.variantId },
        { $inc: { "variants.$[v].stock": item.qty } },
        { arrayFilters: [{ "v._id": item.variantId }], session },
      );
    }

    const paidByUpi = order.payment.status === "submitted" || order.payment.status === "verified";
    if (!paidByUpi) return order;
    return Order.findByIdAndUpdate(
      order._id,
      { $set: { "payment.refund": { status: "pending" } } },
      { returnDocument: "after", lean: true, session },
    );
  });

  if (!cancelled) {
    const order = await Order.findOne(filter, { status: 1 }).lean();
    if (!order) throw notFound("Order");
    throw refused(
      "INVALID_STATE",
      order.status === "cancelled"
        ? "This order is already cancelled."
        : by === "customer"
          ? "This order is already packed, so it can't be cancelled now. Please call the shop."
          : "A delivered order can't be cancelled.",
    );
  }

  if (by === "customer") await notifyAdmin("customer_cancelled", cancelled);
  else await notifyCustomer(cancelled, "cancelled");
  return cancelled;
}

export const cancelMyOrder = (userId: Types.ObjectId, orderId: Types.ObjectId, reason?: string) =>
  cancelOrder({ _id: orderId, userId }, "customer", reason);
