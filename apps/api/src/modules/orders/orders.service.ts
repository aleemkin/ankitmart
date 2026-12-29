import type { Types } from "mongoose";
import { CUSTOMER_CANCELLABLE, OPEN_STATUSES, type OrderStatus, UPI_SENT } from "#shared";
import { notFound, refused } from "../../lib/errors.ts";
import { inTransaction, isDuplicateKey } from "../../lib/mongo.ts";
import { findPage } from "../../lib/pagination.ts";
import {
  clearDoneNotices,
  notifyAdmin,
  notifyCustomer,
} from "../notifications/notifications.service.ts";
import { Product } from "../products/product.model.ts";
import { Order, type OrderDoc, type StatusChangeDoc } from "./order.model.ts";

// ── The customer's orders ────────────────────────────────────────────────────────────────────
export const listMyOrders = (userId: Types.ObjectId, page: number) =>
  findPage<OrderDoc>(Order.find({ userId }).sort({ createdAt: -1 }), page);

export async function getMyOrder(
  userId: Types.ObjectId,
  orderId: Types.ObjectId,
): Promise<OrderDoc> {
  const order = await Order.findOne({ _id: orderId, userId }).lean();
  if (!order) throw notFound("Order");
  return order;
}

/** The customer's order placed with this idempotency key. */
export async function getMyOrderByKey(
  userId: Types.ObjectId,
  idempotencyKey: string,
): Promise<OrderDoc> {
  const order = await Order.findOne({ idempotencyKey, userId }).lean();
  if (!order) throw notFound("Order");
  return order;
}

/**
 * For the `$set` of a pipeline update that finds a UPI payment: it has to be sent back if the
 * order is cancelled at that very moment.
 */
export const refundIfCancelled = {
  "payment.refund": {
    $cond: [{ $eq: ["$status", "cancelled"] }, { status: "pending" }, "$$REMOVE"],
  },
};

/**
 * Saves the UPI reference the customer submits. Only once per order, while the payment is still
 * pending. One UTR can pay for only one order. A customer who paid just before the order was
 * cancelled can still send it, and the payment is then listed as a refund.
 */
export async function submitUpiPayment(
  userId: Types.ObjectId,
  orderId: Types.ObjectId,
  utr: string,
): Promise<OrderDoc> {
  let updated: OrderDoc | null;
  try {
    updated = await Order.findOneAndUpdate(
      { _id: orderId, userId, "payment.method": "upi", "payment.status": "pending" },
      [{ $set: { "payment.status": "submitted", "payment.utr": utr, ...refundIfCancelled } }],
      { returnDocument: "after", lean: true, updatePipeline: true },
    );
  } catch (err) {
    if (!isDuplicateKey(err, "payment.utr")) throw err;
    const other = await Order.findOne({ "payment.utr": utr, userId }, { orderNo: 1 }).lean();
    throw refused(
      "UTR_ALREADY_USED",
      other
        ? `You already sent this UTR for your order ${other.orderNo}. If you paid for this order instead, please call the shop and tell them both order numbers.`
        : "This UTR was already used for another order. If that's a mistake, please call the shop.",
    );
  }
  if (!updated) {
    const { payment } = await getMyOrder(userId, orderId);
    throw refused(
      "INVALID_STATE",
      payment.method !== "upi"
        ? "This order is paid on delivery."
        : payment.status === "collected"
          ? "This order was already paid when it was delivered, so your UTR number wasn't saved. If you also paid by UPI, please call the shop to get it back."
          : "The payment for this order was already sent.",
    );
  }

  await notifyAdmin("utr_submitted", updated);
  return updated;
}

// ── Cancelling ───────────────────────────────────────────────────────────────────────────────
/** Why a customer can't cancel an order with this status. */
function tooLateToCancel(status: OrderStatus): string {
  if (status === "delivered") {
    return "This order was already delivered, so it can't be cancelled.";
  }
  const now = status === "out_for_delivery" ? "on its way" : "packed";
  return `This order is already ${now}, so it can't be cancelled now. Please call the shop.`;
}

/**
 * Cancels the order once, in one transaction: puts its items back in stock and, if the
 * customer sent a UPI payment, marks a refund as due. A second cancel finds nothing to change.
 */
export async function cancelOrder(
  filter: { _id: Types.ObjectId; userId?: Types.ObjectId },
  by: StatusChangeDoc["by"],
  reason: string | undefined,
): Promise<OrderDoc> {
  const allowed = by === "customer" ? CUSTOMER_CANCELLABLE : OPEN_STATUSES;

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

    if (!UPI_SENT.includes(order.payment.status)) return order;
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
          ? tooLateToCancel(order.status)
          : "A delivered order can't be cancelled.",
    );
  }

  await clearDoneNotices(cancelled);
  if (by === "customer") await notifyAdmin("customer_cancelled", cancelled);
  else await notifyCustomer(cancelled, "cancelled");
  return cancelled;
}
