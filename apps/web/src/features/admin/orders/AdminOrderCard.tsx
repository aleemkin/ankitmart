import { ChevronRight, Clock, CreditCard, MapPin, ShoppingBag, Zap } from "lucide-react";
import { Link, useLocation } from "react-router";
import { type AdminOrder, formatPaise, OPEN_STATUSES } from "#shared";
import { plural } from "@/lib/format.ts";
import { ContactButtons } from "./ContactButtons.tsx";
import { Fact, StatusFact } from "./Fact.tsx";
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
  const open = OPEN_STATUSES.includes(order.status);
  return (
    <article className="rounded-xl border bg-card">
      <Link
        state={pathname === "/admin/orders" ? { search } : undefined}
        to={`/admin/orders/${order.id}`}
        className="flex items-start gap-3 p-4 pb-3 hover:bg-accent/40 focus-visible:bg-accent focus-visible:outline-none"
      >
        <div className="grid min-w-0 flex-1 gap-1.5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="font-semibold">{order.address.name}</span>
            <span className="tabular text-sm text-muted-foreground">{order.orderNo}</span>
          </div>
          <StatusFact status={order.status} />
          <Fact icon={order.delivery.type === "express" ? Zap : Clock}>{dueText(order)}</Fact>
          {/* Empty once the customer has deleted their account. */}
          {order.address.line1 && (
            <Fact icon={MapPin}>
              {order.address.line1}
              {order.address.landmark ? `, ${order.address.landmark}` : ""}
            </Fact>
          )}
          <Fact icon={CreditCard}>{paymentSummary(order)}</Fact>
          <Fact icon={ShoppingBag}>
            {plural(unitCount(order), "item")}, {formatPaise(order.amounts.total)}
          </Fact>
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
