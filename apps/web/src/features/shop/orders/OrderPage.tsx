import { Clock, PackageX, PartyPopper, XCircle, Zap } from "lucide-react";
import { Link, useLocation, useParams } from "react-router";
import { formatPaise, OPEN_STATUSES } from "#shared";
import { Bill, BillRow } from "@/components/bill.tsx";
import { OrderTimeline } from "@/components/order-timeline.tsx";
import { Page, PageHeader, Panel } from "@/components/page.tsx";
import { ProductImage } from "@/components/product-image.tsx";
import { EmptyState, Notice, QueryState } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { formatAddress, formatDateTime, formatDay, formatPhone } from "@/lib/format.ts";
import { PAYMENT_METHOD_LABEL, paymentStatusText } from "@/lib/labels.ts";
import { istToday } from "@/lib/time.ts";
import { CallShop } from "../CallShop.tsx";
import { CancelOrder } from "./CancelOrder.tsx";
import { PaymentNotice } from "./PaymentNotice.tsx";
import { useOrder } from "./queries.ts";
import { StatusBadge } from "./StatusBadge.tsx";
import { UpiPayment } from "./UpiPayment.tsx";

export function OrderPage() {
  const { id = "" } = useParams();
  const query = useOrder(id);
  const justPlaced = (useLocation().state as { placed?: boolean } | null)?.placed;

  // 400: the link was cut short, so its id isn't one.
  if (query.error?.status === 404 || query.error?.status === 400) {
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
  const open = OPEN_STATUSES.includes(order.status);
  const late = open && (delivery.slot?.date ?? istToday(new Date(order.createdAt))) < istToday();
  const cancelledBy = order.statusHistory.find((change) => change.status === "cancelled")?.by;
  // These payment notices have their own call button, right where they ask to call.
  const callInNotice =
    payment.status === "rejected" ||
    (payment.method === "upi" && payment.status === "pending" && order.status === "cancelled");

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
          {justPlaced && order.status === "placed" && (
            <Notice tone="success" icon={PartyPopper}>
              <strong>Your order is placed.</strong>{" "}
              {order.upiLink
                ? "Please pay below, or the shop may cancel it."
                : "We'll keep you posted here."}
            </Notice>
          )}
          {order.status === "cancelled" && (
            <Notice tone="error" icon={XCircle}>
              {cancelledBy === "customer" ? "You" : "The shop"} cancelled this order
              {order.cancelReason ? `: ${order.cancelReason}` : "."}
            </Notice>
          )}
          {order.upiLink && <UpiPayment order={order} link={order.upiLink} />}
          <PaymentNotice order={order} />

          <Panel title="Status">
            <OrderTimeline order={order} />
          </Panel>

          <Panel title={`Items (${order.items.reduce((sum, i) => sum + i.qty, 0)})`}>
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
            {open && !delivery.slot && !late && <p className="mt-1 text-sm">As soon as possible</p>}
            {late && (
              <p className="mt-1 text-sm">
                This order is late. Please call the shop if you need to know when it's coming.
              </p>
            )}
            <p className="mt-2 text-sm text-muted-foreground">
              {address.name} · {formatPhone(address.phone)}
              <br />
              {formatAddress(address)}
            </p>
          </Panel>

          <Panel title="Bill">
            <Bill amounts={order.amounts}>
              <BillRow label={PAYMENT_METHOD_LABEL[payment.method]}>
                {paymentStatusText(order)}
              </BillRow>
              {payment.utr && <BillRow label="UTR number">{payment.utr}</BillRow>}
            </Bill>
          </Panel>

          {!callInNotice && <CallShop />}
          {order.canCancel && (
            <div className="grid gap-2">
              <CancelOrder order={order} />
              <p className="text-center text-sm text-muted-foreground">
                You can cancel until your order is packed.
              </p>
            </div>
          )}
          {open && !order.canCancel && (
            <p className="text-sm text-muted-foreground">
              Your order is packed, so it can't be cancelled here. Please call the shop if there's a
              problem.
            </p>
          )}
        </aside>
      </div>
    </Page>
  );
}
