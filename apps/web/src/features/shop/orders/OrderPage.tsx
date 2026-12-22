import { Clock, PackageX, PartyPopper, XCircle, Zap } from "lucide-react";
import { Link, useLocation, useParams } from "react-router";
import { formatPaise } from "#shared";
import { Bill, BillRow } from "@/components/bill.tsx";
import { Page, PageHeader, Panel } from "@/components/page.tsx";
import { EmptyState, Notice, QueryState } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { formatAddress, formatDateTime, formatDay, formatPhone } from "@/lib/format.ts";
import { PAYMENT_METHOD_LABEL, paymentStatusText } from "@/lib/labels.ts";
import { CallShop } from "../CallShop.tsx";
import { ProductImage } from "../catalog/ProductCard.tsx";
import { CancelOrder } from "./CancelOrder.tsx";
import { OrderTimeline } from "./OrderTimeline.tsx";
import { PaymentNotice } from "./PaymentNotice.tsx";
import { useOrder } from "./queries.ts";
import { StatusBadge } from "./StatusBadge.tsx";
import { UpiPayment } from "./UpiPayment.tsx";

export function OrderPage() {
  const { id = "" } = useParams();
  const query = useOrder(id);
  const justPlaced = (useLocation().state as { placed?: boolean } | null)?.placed;

  if (query.error?.status === 404) {
    return (
      <EmptyState
        icon={PackageX}
        art="empty-box"
        title="Order not found"
        action={
          <Button asChild>
            <Link to="/orders">Your orders</Link>
          </Button>
        }
      >
        It may belong to another account, or the link is incomplete.
      </EmptyState>
    );
  }
  if (!query.data) return <QueryState query={query} />;
  const order = query.data;
  const { address, delivery, payment } = order;

  return (
    <Page>
      <PageHeader
        title={`Order ${order.orderNo}`}
        back="/orders"
        // The status sits under the order number, so the number keeps to one line on phones.
        subtitle={
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <StatusBadge status={order.status} />
            Placed {formatDateTime(order.createdAt)}
          </span>
        }
      />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="grid min-w-0 gap-4">
          {justPlaced && (
            <Notice tone="success" icon={PartyPopper}>
              <strong>Your order is placed.</strong>{" "}
              {order.upiLink ? "Please pay below to complete it." : "We'll keep you posted here."}
            </Notice>
          )}
          {order.status === "cancelled" && (
            <Notice tone="error" icon={XCircle}>
              This order was cancelled{order.cancelReason ? `: ${order.cancelReason}` : "."}
            </Notice>
          )}
          {order.upiLink && <UpiPayment order={order} link={order.upiLink} />}
          <PaymentNotice order={order} />

          <Panel title="Status">
            <OrderTimeline order={order} />
          </Panel>

          <Panel title={`Items (${order.items.length})`}>
            <ul className="grid gap-3">
              {order.items.map((item) => (
                <li key={item.variantId} className="flex items-center gap-3">
                  <ProductImage
                    src={item.image ?? undefined}
                    alt=""
                    className="size-14 shrink-0 rounded-lg border"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 font-semibold">{item.name}</p>
                    <p className="tabular text-sm text-muted-foreground">
                      {item.variantLabel} · {item.qty} × {formatPaise(item.price)}
                    </p>
                  </div>
                  <p className="tabular font-semibold">{formatPaise(item.price * item.qty)}</p>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <aside className="grid min-w-0 gap-4 lg:sticky lg:top-24">
          <Panel title="Delivery">
            <p className="flex items-center gap-1.5 font-semibold">
              {delivery.slot ? (
                <>
                  <Clock className="size-4 text-primary" aria-hidden />
                  {formatDay(delivery.slot.date)}, {delivery.slot.label}
                </>
              ) : (
                <>
                  <Zap className="size-4 text-offer" aria-hidden />
                  Express delivery
                </>
              )}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              {address.name} · {formatPhone(address.phone)}
              <br />
              {formatAddress(address)}
            </p>
          </Panel>

          <Panel title="Bill">
            <Bill amounts={order.amounts}>
              <BillRow label={PAYMENT_METHOD_LABEL[payment.method]}>
                {paymentStatusText(payment)}
              </BillRow>
              {payment.utr && <BillRow label="UTR number">{payment.utr}</BillRow>}
            </Bill>
          </Panel>

          {/* A payment that wasn't found has its own call button, right where it says so. */}
          {payment.status !== "rejected" && <CallShop />}
          {order.canCancel && <CancelOrder order={order} />}
        </aside>
      </div>
    </Page>
  );
}
