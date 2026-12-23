import { ChevronRight, Zap } from "lucide-react";
import { Link, useLocation } from "react-router";
import { type AdminOrder, formatPaise, OPEN_STATUSES } from "#shared";
import { plural } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";
import { StatusBadge } from "../../shop/orders/StatusBadge.tsx";
import { ContactButtons } from "./ContactButtons.tsx";
import { NextStepButton } from "./NextStepButton.tsx";
import { dueText, paymentSummary, unitCount } from "./order-text.ts";

/** An order in a list: who, where, when, how it's paid, and what to do next. */
export function AdminOrderCard({
  order,
  actions = true,
}: {
  order: AdminOrder;
  actions?: boolean;
}) {
  // The order's "Orders" link goes back to the same search and filters.
  const { pathname, search } = useLocation();
  const pay = paymentSummary(order);
  const due = dueText(order);
  const express = order.delivery.type === "express";
  const open = OPEN_STATUSES.includes(order.status);
  return (
    <article className="rounded-xl border bg-card">
      <Link
        state={pathname === "/admin/orders" ? { search } : undefined}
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
              express && "text-offer",
              due.startsWith("Overdue") && "text-destructive",
            )}
          >
            {express && <Zap className="size-4" aria-hidden />}
            {due}
          </p>
          <p className="text-sm">
            <span className="font-semibold">{order.address.name}</span>
            {/* Empty once the customer has deleted their account. */}
            {order.address.line1 && (
              <span className="text-muted-foreground">
                {" · "}
                {order.address.line1}
                {order.address.landmark ? `, ${order.address.landmark}` : ""}
              </span>
            )}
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
            <span className="text-muted-foreground">{plural(unitCount(order), "item")}</span>
          </p>
        </div>
        <ChevronRight className="mt-1 size-5 shrink-0 text-muted-foreground" aria-hidden />
      </Link>
      {actions && open && (
        <div className="flex flex-wrap gap-2 border-t p-3">
          <ContactButtons address={order.address} />
          <NextStepButton order={order} className="ml-auto h-9" />
        </div>
      )}
    </article>
  );
}
