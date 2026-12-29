import { ChevronRight, Package, Zap } from "lucide-react";
import { Link } from "react-router";
import { formatPaise, type Order } from "#shared";
import { Page, PageHeader } from "@/components/page.tsx";
import { ProductImage } from "@/components/product-image.tsx";
import { EmptyState, QueryState, ShowMore, StaleNotice } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { formatDateTime, formatDay } from "@/lib/format.ts";
import { UnansweredOrder } from "../checkout/UnansweredOrder.tsx";
import { useOrders } from "./queries.ts";
import { StatusBadge } from "./StatusBadge.tsx";

/** What the customer should know about the money, if anything. */
function paymentLine({ status, payment, upiLink }: Order): string | undefined {
  if (payment.refund?.status === "done") return "Refunded";
  if (payment.status === "submitted") return "Payment being checked";
  if (payment.refund) return "Refund to come";
  if (payment.status === "rejected" && status !== "cancelled") return "Payment not found";
  if (upiLink) return "Waiting for your UPI payment";
}

export function OrdersPage() {
  const query = useOrders();
  const orders = query.data?.items ?? [];
  return (
    <Page narrow>
      <PageHeader title="Your orders" />
      <UnansweredOrder className="mb-3" />
      <QueryState query={query}>
        <div className="mb-3 empty:hidden">
          <StaleNotice query={query} />
        </div>
        {orders.length === 0 ? (
          <EmptyState
            icon={Package}
            art="empty-box"
            title="No orders yet"
            action={
              <Button asChild>
                <Link to="/">Start shopping</Link>
              </Button>
            }
          >
            Once you place an order, you can follow it here, from packing to your door.
          </EmptyState>
        ) : (
          <ul className="grid gap-3">
            {orders.map((order) => (
              <li key={order.id}>
                <Link
                  to={`/orders/${order.id}`}
                  className="flex items-center gap-3 rounded-xl border bg-card p-4 transition-colors hover:border-primary/50 focus-ring"
                >
                  <div className="grid min-w-0 flex-1 gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{order.orderNo}</span>
                      <StatusBadge status={order.status} />
                      {order.delivery.type === "express" && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-offer">
                          <Zap className="size-3.5" aria-hidden />
                          Express
                        </span>
                      )}
                    </div>
                    <div className="flex -space-x-2">
                      {order.items.slice(0, 4).map((item) => (
                        <ProductImage
                          key={item.variantId}
                          src={item.image ?? undefined}
                          alt=""
                          className="size-10 rounded-lg border-2 border-card"
                        />
                      ))}
                      {order.items.length > 4 && (
                        <span className="flex size-10 items-center justify-center rounded-lg border-2 border-card bg-muted text-xs font-bold">
                          +{order.items.length - 4}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      <span className="tabular font-semibold text-foreground">
                        {formatPaise(order.amounts.total)}
                      </span>
                      {" · "}
                      {order.delivery.slot
                        ? `${formatDay(order.delivery.slot.date)}, ${order.delivery.slot.label}`
                        : `Placed ${formatDateTime(order.createdAt)}`}
                    </p>
                    {paymentLine(order) && (
                      <p className="text-sm font-semibold">{paymentLine(order)}</p>
                    )}
                  </div>
                  <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
        <ShowMore query={query} label="Show older orders" />
      </QueryState>
    </Page>
  );
}
