import { ChevronRight, Zap } from "lucide-react";
import { Link } from "react-router";
import type { AdminOrder } from "#shared";
import { formatPaise } from "#shared";
import { formatDay, plural } from "@/lib/format.ts";
import { COLLECTED_VIA_LABEL } from "@/lib/labels.ts";
import { istToday } from "@/lib/time.ts";
import { cn } from "@/lib/utils.ts";
import { StatusBadge } from "../../shop/orders/StatusBadge.tsx";

/** What the admin should do next with the payment, in a few words. */
function paymentSummary(order: AdminOrder): { text: string; tone: "ok" | "todo" | "bad" } {
  const { payment } = order;
  const total = formatPaise(order.amounts.total);
  if (payment.status === "collected") {
    return {
      text: `Paid on delivery${payment.collectedVia ? ` (${COLLECTED_VIA_LABEL[payment.collectedVia]})` : ""}`,
      tone: "ok",
    };
  }
  if (payment.method === "cod") return { text: `Collect ${total}`, tone: "todo" };
  switch (payment.status) {
    case "verified":
      return { text: "Paid by UPI", tone: "ok" };
    case "submitted":
      return { text: `UTR to check: ${payment.utr ?? ""}`, tone: "todo" };
    case "rejected":
      return { text: `UPI not found. Collect ${total}`, tone: "bad" };
    default:
      return { text: `UPI not paid yet (${total})`, tone: "bad" };
  }
}

/** When the order is due: "Express", "Today, 5–7 PM", or "Overdue: Fri, 18 Dec, 5–7 PM". */
export function dueText(order: AdminOrder): string {
  const slot = order.delivery.slot;
  if (order.delivery.type === "express" || !slot) return "Express";
  const today = istToday();
  const day =
    slot.date === today
      ? "Today"
      : slot.date < today
        ? `Overdue: ${formatDay(slot.date)}`
        : formatDay(slot.date);
  return `${day}, ${slot.label}`;
}

/** An order in a list: who, where, when and how it's paid. */
export function AdminOrderCard({ order }: { order: AdminOrder }) {
  const pay = paymentSummary(order);
  return (
    <article className="rounded-xl border bg-card">
      <Link
        to={`/admin/orders/${order.id}`}
        className="flex items-start gap-3 p-4 pb-3 hover:bg-accent/40 focus-visible:bg-accent focus-visible:outline-none"
      >
        <div className="grid min-w-0 flex-1 gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">{order.orderNo}</span>
            <StatusBadge status={order.status} />
          </div>
          <p
            className={cn(
              "flex items-center gap-1 text-sm font-semibold",
              order.delivery.type === "express"
                ? "text-offer"
                : dueText(order).startsWith("Overdue")
                  ? "text-destructive"
                  : "text-foreground",
            )}
          >
            {order.delivery.type === "express" && <Zap className="size-4" aria-hidden />}
            {dueText(order)}
          </p>
          <p className="text-sm">
            <span className="font-semibold">{order.customer.name || order.address.name}</span>
            <span className="text-muted-foreground">
              {" · "}
              {order.address.line1}
              {order.address.landmark ? `, ${order.address.landmark}` : ""}
            </span>
          </p>
          <p className="tabular text-sm">
            <span className="font-semibold">{formatPaise(order.amounts.total)}</span>
            {" · "}
            <span
              className={cn(
                pay.tone === "ok" && "text-primary",
                pay.tone === "todo" && "font-semibold text-warning-foreground",
                pay.tone === "bad" && "font-semibold text-destructive",
              )}
            >
              {pay.text}
            </span>
            {" · "}
            <span className="text-muted-foreground">{plural(order.items.length, "item")}</span>
          </p>
        </div>
        <ChevronRight className="mt-1 size-5 shrink-0 text-muted-foreground" aria-hidden />
      </Link>
    </article>
  );
}
