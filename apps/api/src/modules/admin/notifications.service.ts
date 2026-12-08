import type { Types } from "mongoose";
import type { AdminNotification as AdminNotificationDto, AdminNotificationType } from "#shared";
import { type PushMessage, sendPush } from "../../lib/firebase.ts";
import { logger } from "../../lib/logger.ts";
import { iso } from "../../lib/mongo.ts";
import { Admin } from "../auth/admin.model.ts";
import type { OrderDoc } from "../orders/order.model.ts";
import { User } from "../users/user.model.ts";
import { AdminNotification, type AdminNotificationDoc } from "./admin.models.ts";

/** An account keeps at most this many push tokens; old app installs drop off. */
const MAX_PUSH_TOKENS = 5;

/** Whose push tokens: a customer's, or the admin's. */
type PushOwner = "user" | "admin";

async function updateTokens(owner: PushOwner, id: Types.ObjectId, update: object): Promise<void> {
  // Both models keep their tokens in `fcmTokens`, so the same update works for either.
  const filter = { _id: id };
  if (owner === "user") await User.updateOne(filter, update as never);
  else await Admin.updateOne(filter, update as never);
}

/**
 * Saves the push token of the app install on this account. Done in one update, so two saves at
 * the same moment can't add the token twice.
 */
export async function addPushToken(
  owner: PushOwner,
  id: Types.ObjectId,
  token: string,
): Promise<void> {
  await updateTokens(owner, id, [
    {
      $set: {
        fcmTokens: {
          $slice: [
            {
              $concatArrays: [
                { $filter: { input: "$fcmTokens", cond: { $ne: ["$$this", token] } } },
                [token],
              ],
            },
            -MAX_PUSH_TOKENS,
          ],
        },
      },
    },
  ]);
}

const ADMIN_MESSAGES: Record<AdminNotificationType, (orderNo: string) => string> = {
  new_order: (no) => `New order ${no}`,
  utr_submitted: (no) => `UPI payment to check for ${no}`,
  customer_cancelled: (no) => `${no} was cancelled by the customer`,
};

export const toAdminNotification = (n: AdminNotificationDoc): AdminNotificationDto => ({
  id: String(n._id),
  type: n.type,
  orderId: String(n.orderId),
  orderNo: n.orderNo,
  message: ADMIN_MESSAGES[n.type](n.orderNo),
  createdAt: iso(n.createdAt),
});

/**
 * Tells the admin: a notice in the website admin panel, and a push to the app in admin mode.
 * Runs after the order is saved, and never fails the request that caused it.
 */
export async function notifyAdmin(
  type: AdminNotificationType,
  order: Pick<OrderDoc, "_id" | "orderNo">,
): Promise<void> {
  try {
    await AdminNotification.create({ type, orderId: order._id, orderNo: order.orderNo });
    const admin = await Admin.findOne({}, { fcmTokens: 1 }).lean();
    if (!admin?.fcmTokens.length) return;
    const message = ADMIN_MESSAGES[type](order.orderNo);
    void push("admin", admin._id, admin.fcmTokens, {
      title: type === "new_order" ? "New order" : "AnkitMart",
      body: message,
      data: { type, orderId: String(order._id) },
    });
  } catch (err) {
    logger.error({ err, type, orderNo: order.orderNo }, "Couldn't notify the admin");
  }
}

export type CustomerEvent =
  | "confirmed"
  | "packed"
  | "out_for_delivery"
  | "delivered"
  | "cancelled"
  | "payment_verified"
  | "payment_rejected"
  | "refund_done";

const CUSTOMER_MESSAGES: Record<CustomerEvent, (no: string) => { title: string; body: string }> = {
  confirmed: (no) => ({ title: "Order confirmed", body: `We're getting your order ${no} ready.` }),
  packed: (no) => ({ title: "Order packed", body: `Your order ${no} is packed.` }),
  out_for_delivery: (no) => ({
    title: "On the way",
    body: `Your order ${no} is out for delivery.`,
  }),
  delivered: (no) => ({ title: "Delivered", body: `Your order ${no} was delivered. Thank you!` }),
  cancelled: (no) => ({ title: "Order cancelled", body: `Your order ${no} was cancelled.` }),
  payment_verified: (no) => ({
    title: "Payment received",
    body: `We've received your UPI payment for ${no}.`,
  }),
  payment_rejected: (no) => ({
    title: "Payment not found",
    body: `We couldn't find your UPI payment for ${no}. Please call the shop.`,
  }),
  refund_done: (no) => ({ title: "Refund sent", body: `We've sent your refund for ${no}.` }),
};

/** Push to the customer's Android app. Never fails the request that caused it. */
export async function notifyCustomer(
  order: Pick<OrderDoc, "_id" | "orderNo" | "userId">,
  event: CustomerEvent,
): Promise<void> {
  if (!order.userId) return;
  try {
    const user = await User.findById(order.userId, { fcmTokens: 1 }).lean();
    if (!user?.fcmTokens.length) return;
    void push("user", user._id, user.fcmTokens, {
      ...CUSTOMER_MESSAGES[event](order.orderNo),
      data: { type: event, orderId: String(order._id) },
    });
  } catch (err) {
    logger.error({ err, event, orderNo: order.orderNo }, "Couldn't notify the customer");
  }
}

/** Sends the push and forgets tokens of app installs that are gone. */
async function push(
  owner: PushOwner,
  id: Types.ObjectId,
  tokens: string[],
  message: PushMessage,
): Promise<void> {
  const gone = await sendPush(tokens, message);
  if (gone.length) {
    await updateTokens(owner, id, { $pull: { fcmTokens: { $in: gone } } }).catch((err) => {
      logger.error({ err }, "Couldn't remove old push tokens");
    });
  }
}

// ── The admin panel's notice list ────────────────────────────────────────────────────────────

export async function listAdminNotifications(): Promise<AdminNotificationDoc[]> {
  return AdminNotification.find().sort({ createdAt: -1 }).limit(100).lean();
}

export async function dismissAdminNotification(id: Types.ObjectId): Promise<void> {
  await AdminNotification.deleteOne({ _id: id });
}

export async function clearAdminNotifications(): Promise<void> {
  await AdminNotification.deleteMany({});
}
