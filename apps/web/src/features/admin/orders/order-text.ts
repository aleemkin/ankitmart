import { type AdminOrder, formatPaise } from "#shared";
import { formatDay } from "@/lib/format.ts";
import { paymentStatusText } from "@/lib/labels.ts";
import { istToday } from "@/lib/time.ts";

/** Whether the money for an order still has to come from the customer at the door. */
export const toCollect = ({ payment }: AdminOrder) =>
  payment.status === "pending" || payment.status === "rejected";

/** The order's payment in a few words: what's done, or what the admin should do next. */
export function paymentSummary(order: AdminOrder): { text: string; tone: "ok" | "todo" | "bad" } {
  const { payment } = order;
  const total = formatPaise(order.amounts.total);
  switch (payment.status) {
    case "submitted":
      return { text: `UTR to check: ${payment.utr ?? ""}`, tone: "todo" };
    case "rejected":
      return { text: `UPI not found. Collect ${total}`, tone: "bad" };
    case "pending":
      return payment.method === "cod"
        ? { text: `Collect ${total}`, tone: "todo" }
        : { text: `UPI not paid yet (${total})`, tone: "bad" };
    default:
      return {
        text: payment.status === "verified" ? "Paid by UPI" : paymentStatusText(payment),
        tone: "ok",
      };
  }
}

/** When the order is due: "Express", "Today, 5–7 PM", or "Overdue: Fri, 18 Dec, 5–7 PM". */
export function dueText({ delivery: { slot } }: AdminOrder): string {
  if (!slot) return "Express";
  const today = istToday();
  const day = slot.date === today ? "Today" : formatDay(slot.date);
  const overdue = slot.date < today;
  return `${overdue ? "Overdue: " : ""}${day}, ${slot.label}`;
}
