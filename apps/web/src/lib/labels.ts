import type { CollectedVia, Order, OrderStatus, PaymentMethod, PaymentStatus } from "#shared";

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  placed: "Placed",
  confirmed: "Confirmed",
  packed: "Packed",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  cod: "Pay on delivery",
  upi: "UPI",
};

const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  pending: "Not paid yet",
  submitted: "Payment being checked",
  verified: "Paid",
  rejected: "Payment not found",
  collected: "Paid on delivery",
};

export const COLLECTED_VIA_LABEL: Record<CollectedVia, string> = {
  cash: "Cash",
  upi: "UPI at the door",
};

/** "Not paid yet", or "Paid on delivery (Cash)" once the money was collected. */
export function paymentStatusText({ status, payment }: Pick<Order, "status" | "payment">): string {
  if (payment.refund?.status === "done") return "Refunded";
  if (status === "cancelled" && payment.status === "pending") return "Nothing to pay";
  const via = payment.collectedVia;
  return PAYMENT_STATUS_LABEL[payment.status] + (via ? ` (${COLLECTED_VIA_LABEL[via]})` : "");
}

/** The steps every order goes through, in order, for the timeline. */
export const ORDER_STEPS: OrderStatus[] = [
  "placed",
  "confirmed",
  "packed",
  "out_for_delivery",
  "delivered",
];
