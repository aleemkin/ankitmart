import type { Model, Types } from "mongoose";
import type { AdminNotification as AdminNotificationDto, AdminNotificationType } from "#shared";
import { type PushMessage, sendPush } from "../../lib/firebase.ts";
import { logger } from "../../lib/logger.ts";
import { iso } from "../../lib/mongo.ts";
import { Admin } from "../auth/admin.model.ts";
import type { OwnerType } from "../auth/session.model.ts";
import type { OrderDoc } from "../orders/order.model.ts";
import { User } from "../users/user.model.ts";
import { AdminNotification, type AdminNotificationDoc } from "./notification.model.ts";

/** An account keeps at most this many push tokens; old app installs drop off. */
const MAX_PUSH_TOKENS = 5;

/** Both accounts keep their push tokens in `fcmTokens`, so the same updates work for either. */
const accounts = (owner: OwnerType) =>
  (owner === "user" ? User : Admin) as unknown as Model<{ fcmTokens: string[] }>;

/** Saves the push token of an app install on this account, once, as the newest. */
export async function addPushToken(
  owner: OwnerType,
  id: Types.ObjectId,
  token: string,
): Promise<void> {
  await removePushTokens(owner, id, [token]);
  await accounts(owner).updateOne(
    { _id: id, fcmTokens: { $ne: token } },
    { $push: { fcmTokens: { $each: [token], $slice: -MAX_PUSH_TOKENS } } },
  );
}

export async function removePushTokens(
  owner: OwnerType,
  id: Types.ObjectId,
  tokens: string[],
): Promise<void> {
  await accounts(owner).updateOne({ _id: id }, { $pull: { fcmTokens: { $in: tokens } } });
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
    body: `We couldn't find your UPI payment for ${no}. Open the order to see what to do.`,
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
  owner: OwnerType,
  id: Types.ObjectId,
  tokens: string[],
  message: PushMessage,
): Promise<void> {
  const gone = await sendPush(tokens, message);
  if (gone.length) {
    await removePushTokens(owner, id, gone).catch((err) => {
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
