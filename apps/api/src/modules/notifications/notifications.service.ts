import type { Model, Types } from "mongoose";
import type { AdminNotification as AdminNotificationDto, AdminNotificationType } from "#shared";
import { type PushMessage, sendPush } from "../../lib/firebase.ts";
import { logger } from "../../lib/logger.ts";
import { iso } from "../../lib/mongo.ts";
import { Admin } from "../auth/admin.model.ts";
import type { OwnerType } from "../auth/session.model.ts";
import type { OrderDoc } from "../orders/order.model.ts";
import { User } from "../users/user.model.ts";
import { type CustomerEvent, customerMessage, newOrderPush, noticeText } from "./messages.ts";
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

export const toAdminNotification = (n: AdminNotificationDoc): AdminNotificationDto => ({
  id: String(n._id),
  type: n.type,
  orderId: String(n.orderId),
  orderNo: n.orderNo,
  message: noticeText(n),
  createdAt: iso(n.createdAt),
});

/**
 * Tells the admin: a notice in the website admin panel, and a push to the app in admin mode.
 * Runs after the order is saved, and never fails the request that caused it.
 */
export async function notifyAdmin(type: AdminNotificationType, order: OrderDoc): Promise<void> {
  try {
    const refundDue = order.payment.refund?.status === "pending";
    const notice = await AdminNotification.create({
      type,
      orderId: order._id,
      orderNo: order.orderNo,
      ...(refundDue && { refundAmount: order.amounts.total }),
    });
    const admin = await Admin.findOne({}, { fcmTokens: 1 }).lean();
    if (!admin?.fcmTokens.length) return;
    void push("admin", admin._id, admin.fcmTokens, {
      ...(type === "new_order"
        ? newOrderPush(order)
        : { title: "AnkitMart", body: noticeText(notice) }),
      data: { type, orderId: String(order._id) },
    });
  } catch (err) {
    logger.error({ err, type, orderNo: order.orderNo }, "Couldn't notify the admin");
  }
}

/**
 * Removes the notices of this order whose work is done, so the list holds what still waits for
 * the admin. Called after every change of the order. Never fails the request that caused it.
 */
export async function clearDoneNotices(order: OrderDoc): Promise<void> {
  const { status, refund } = order.payment;
  const done: AdminNotificationType[] = [];
  if (order.status !== "placed") done.push("new_order");
  if (status !== "submitted" || refund?.status === "done") done.push("utr_submitted");
  // A newer notice is about a change this copy of the order doesn't know yet, such as a UTR sent
  // while the shop was cancelling.
  const known = { orderId: order._id, createdAt: { $lt: order.updatedAt } };
  try {
    await AdminNotification.deleteMany({ ...known, type: { $in: done } });
    // A cancellation stays until it's dismissed, but no longer asks for a refund.
    if (refund?.status !== "pending") {
      await AdminNotification.updateMany(known, { $unset: { refundAmount: "" } });
    }
  } catch (err) {
    logger.error({ err, orderNo: order.orderNo }, "Couldn't remove old notices");
  }
}

/** Push to the customer's Android app. Never fails the request that caused it. */
export async function notifyCustomer(order: OrderDoc, event: CustomerEvent): Promise<void> {
  if (!order.userId) return;
  try {
    const user = await User.findById(order.userId, { fcmTokens: 1 }).lean();
    if (!user?.fcmTokens.length) return;
    // A newer message about the order's status replaces the older one on the phone, and so does
    // one about its payment, but a status never hides "Payment not found".
    const about = ["payment_verified", "payment_rejected", "refund_done"].includes(event)
      ? "payment"
      : "status";
    void push("user", user._id, user.fcmTokens, {
      ...customerMessage(event, order),
      tag: `${order._id}-${about}`,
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

/** Removes all notices, or with `upTo` only that one and older ones, so none goes unseen. */
export async function clearAdminNotifications(upTo?: Types.ObjectId): Promise<void> {
  await AdminNotification.deleteMany(upTo ? { _id: { $lte: upTo } } : {});
}
