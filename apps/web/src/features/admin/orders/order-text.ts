import { type AdminOrder, formatPaise, OPEN_STATUSES } from "#shared";
import { formatDay } from "@/lib/format.ts";
import { paymentStatusText } from "@/lib/labels.ts";
import { istToday } from "@/lib/time.ts";

/** Whether the money for an order still has to come from the customer at the door. */
export const toCollect = ({ payment }: AdminOrder) =>
  payment.status === "pending" || payment.status === "rejected";

/** The order's payment in a few words: what's done, or what the admin should do next. */
export function paymentSummary(order: AdminOrder): string {
  const { payment, status } = order;
  const total = formatPaise(order.amounts.total);
  if (payment.refund?.status === "done") return "Refunded";
  if (payment.refund) {
    // Nobody knows yet whether the money ever came.
    const check =
      payment.status === "submitted" ? `Check UTR ${payment.utr ?? ""}, then refund` : "Refund";
    return `${check} ${total}`;
  }
  if (status === "cancelled") return "Nothing to collect";
  switch (payment.status) {
    case "submitted":
      return `UTR to check: ${payment.utr ?? ""}`;
    case "rejected":
      // Nobody is left to collect it from once the customer has deleted their account.
      return order.customer.id ? `UPI not found. Collect ${total}` : `UPI not found (${total})`;
    case "pending":
      return payment.method === "cod" ? `Collect ${total}` : `No UTR sent yet (${total})`;
    default:
      return payment.status === "verified" ? "Paid by UPI" : paymentStatusText(order);
  }
}

/** When the order is due: "Express, today", "Today, 5–7 PM", or "Overdue: Fri, 18 Dec, 5–7 PM". */
export function dueText({ delivery: { slot }, status, createdAt }: AdminOrder): string {
  const today = istToday();
  // An Express order is due on the day it was placed.
  const date = slot?.date ?? istToday(new Date(createdAt));
  const overdue = date < today && OPEN_STATUSES.includes(status) ? "Overdue: " : "";
  if (!slot) return `${overdue}Express, ${date === today ? "today" : formatDay(date)}`;
  return `${overdue}${date === today ? "Today" : formatDay(date)}, ${slot.label}`;
}

/** How many things to pack: 3 packs of rice count as 3, as in the customer's cart. */
export const unitCount = ({ items }: AdminOrder) => items.reduce((sum, item) => sum + item.qty, 0);

/**
 * How the customer learns of a change. Only the app gets push messages; on the website they have
 * to open the order, which a blocked customer can't. Empty once the account is deleted.
 */
export function customerSees({ customer }: AdminOrder, what: string): string {
  if (!customer.id) return "";
  if (customer.isBlocked) return "This customer is blocked, so they can't see their order.";
  return `The customer sees on their order that ${what}, but only the app sends them a message.`;
}

/** The shop never has the customer's UPI ID, so this is how to find where a refund goes. */
export const REFUND_TO =
  "Find the payment by its UTR in your bank or UPI app to see who paid, or call the customer for their UPI ID.";
/** The same once nobody is left to call. */
export const REFUND_TO_DELETED =
  "This customer deleted their account. Find the payment by its UTR in your bank or UPI app, and send the money back to whoever paid.";

/** Under what the admin types about an order: it isn't removed with the customer's account. */
export const NOTE_HINT = "Stays with the order. Don't write the customer's name or phone number.";
