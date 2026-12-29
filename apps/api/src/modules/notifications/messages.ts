import { formatPaise } from "#shared";
import { istDate } from "../../lib/time.ts";
import type { OrderDoc } from "../orders/order.model.ts";
import type { AdminNotificationDoc } from "./notification.model.ts";

interface PushText {
  title: string;
  body: string;
}

// ── For the admin ────────────────────────────────────────────────────────────────────────────

/** The text of a notice in the admin panel. */
export function noticeText({
  type,
  orderNo,
  refundAmount,
}: Pick<AdminNotificationDoc, "type" | "orderNo" | "refundAmount">): string {
  const refund = refundAmount === undefined ? undefined : formatPaise(refundAmount);
  switch (type) {
    case "new_order":
      return `New order ${orderNo}`;
    case "utr_submitted":
      return refund
        ? `UPI payment to check for ${orderNo}. The order was cancelled, so refund ${refund} if it arrived.`
        : `UPI payment to check for ${orderNo}`;
    case "customer_cancelled":
      return refund
        ? `${orderNo} was cancelled by the customer. Check its payment and refund ${refund}.`
        : `${orderNo} was cancelled by the customer`;
  }
}

/** The push for a new order says when it's due, so the admin needn't open it to know. */
export function newOrderPush(order: OrderDoc): PushText {
  const { delivery, orderNo, amounts } = order;
  const isToday = order.deliveryDate === istDate(order.createdAt);
  const [title, due] =
    delivery.type === "express"
      ? ["New Express order", "Express"]
      : isToday
        ? ["New order for today", `today ${delivery.slot?.label}`]
        : ["New order for tomorrow", `tomorrow ${delivery.slot?.label}`];
  // The app shows only the body while it's open, so the body says what it is too.
  return { title, body: `New order ${orderNo}: ${due}, ${formatPaise(amounts.total)}` };
}

// ── For the customer ─────────────────────────────────────────────────────────────────────────

export type CustomerEvent =
  | "confirmed"
  | "packed"
  | "out_for_delivery"
  | "delivered"
  | "cancelled"
  | "payment_verified"
  | "payment_rejected"
  | "refund_done";

/** Sent only when the shop cancelled: why, and what happens to money already sent. */
function cancelledBody({ orderNo, cancelReason, payment }: OrderDoc): string {
  const reason = cancelReason?.replace(/[\s.]+$/, "");
  const money = {
    verified: " We'll send your payment back.",
    submitted: " Once we find your payment, we'll send it back.",
    pending: "",
    rejected: "",
    collected: "",
  }[payment.status];
  return `The shop cancelled your order ${orderNo}${reason ? `: ${reason}` : ""}.${money}`;
}

export function customerMessage(event: CustomerEvent, order: OrderDoc): PushText {
  const no = order.orderNo;
  switch (event) {
    case "confirmed":
      return { title: "Order confirmed", body: `We're getting your order ${no} ready.` };
    case "packed":
      return { title: "Order packed", body: `Your order ${no} is packed.` };
    case "out_for_delivery":
      return { title: "On the way", body: `Your order ${no} is out for delivery.` };
    case "delivered":
      return { title: "Delivered", body: `Your order ${no} was delivered. Thank you!` };
    case "cancelled":
      return { title: "Order cancelled", body: cancelledBody(order) };
    case "payment_verified":
      return order.status === "cancelled"
        ? {
            title: "Payment found",
            body: `We found your UPI payment for ${no}. We'll send it back to you, because the order was cancelled.`,
          }
        : { title: "Payment received", body: `We've received your UPI payment for ${no}.` };
    case "payment_rejected":
      return {
        title: "Payment not found",
        body: `We couldn't find your UPI payment for ${no}. Open the order to see what to do.`,
      };
    case "refund_done":
      return { title: "Refund sent", body: `We've sent your refund for ${no}.` };
  }
}
