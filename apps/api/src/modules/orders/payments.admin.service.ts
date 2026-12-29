import type { QueryFilter, Types, UpdateQuery, UpdateWithAggregationPipeline } from "mongoose";
import type { CollectedVia } from "#shared";
import type { CustomerEvent } from "../notifications/messages.ts";
import { clearDoneNotices, notifyCustomer } from "../notifications/notifications.service.ts";
import { Order, type OrderDoc } from "./order.model.ts";
import { getOrder, invalid } from "./orders.admin.service.ts";
import { refundIfCancelled } from "./orders.service.ts";

// What the admin does with UPI payments and refunds.

async function updatePayment(
  id: Types.ObjectId,
  filter: QueryFilter<OrderDoc>,
  update: UpdateQuery<OrderDoc> | UpdateWithAggregationPipeline,
  event: CustomerEvent | undefined,
  notPossible: string,
): Promise<OrderDoc> {
  const order = await Order.findOneAndUpdate({ _id: id, ...filter }, update, {
    returnDocument: "after",
    lean: true,
    updatePipeline: true,
  });
  if (!order) {
    await getOrder(id); // 404 if it doesn't exist
    throw invalid(notPossible);
  }
  await clearDoneNotices(order);
  if (event) await notifyCustomer(order, event);
  return order;
}

/**
 * The admin found the money in the shop's account, also when it turns up after the payment was
 * marked as not found. If the order was cancelled, it now has to be sent back.
 */
export const verifyPayment = (id: Types.ObjectId) =>
  updatePayment(
    id,
    {
      "payment.method": "upi",
      "payment.status": { $in: ["submitted", "rejected"] },
      "payment.refund.status": { $ne: "done" },
    },
    [{ $set: { "payment.status": "verified", ...refundIfCancelled } }],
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

/**
 * Delivered orders whose UPI payment is still to check, or wasn't found and isn't paid yet,
 * oldest first. Without orders of deleted accounts: nobody can be asked for that money.
 */
export async function listUnsettledPayments(): Promise<OrderDoc[]> {
  return Order.find({
    status: "delivered",
    "payment.method": "upi",
    "payment.status": { $in: ["submitted", "rejected"] },
    userId: { $ne: null },
  })
    .sort({ createdAt: 1 })
    .lean();
}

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
