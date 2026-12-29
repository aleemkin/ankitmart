import { Clock, Info, PackageX, PartyPopper, XCircle, Zap } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useParams } from "react-router";
import { formatPaise, OPEN_STATUSES } from "#shared";
import { Bill, BillRow } from "@/components/bill.tsx";
import { OrderTimeline } from "@/components/order-timeline.tsx";
import { Page, PageHeader, Panel } from "@/components/page.tsx";
import { ProductImage } from "@/components/product-image.tsx";
import { EmptyState, Notice, QueryState, StaleNotice } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { formatAddress, formatDateTime, formatDay, formatPhone } from "@/lib/format.ts";
import { PAYMENT_METHOD_LABEL, paymentStatusText } from "@/lib/labels.ts";
import { istToday } from "@/lib/time.ts";
import { CallShop } from "../CallShop.tsx";
import { CancelOrder } from "./CancelOrder.tsx";
import { PaymentNotice } from "./PaymentNotice.tsx";
import { canSendUtr, useOrder } from "./queries.ts";
import { StatusBadge } from "./StatusBadge.tsx";
import { UpiPayment } from "./UpiPayment.tsx";

/** Slots have no end time; this long after the start, most are over. */
const SLOT_HOURS = 3;

const isOverdue = ({ date, startTime }: { date: string; startTime: string }, now: Date) =>
  now.getTime() - Date.parse(`${date}T${startTime}:00+05:30`) >= SLOT_HOURS * 60 * 60_000;

export function OrderPage() {
  const { id = "" } = useParams();
  return <OneOrder key={id} id={id} />;
}

function OneOrder({ id }: { id: string }) {
  // Kept here, so the number stays while the order changes around the form.
  const [utr, setUtr] = useState("");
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
  // As of the last refresh, so that a page left open goes on counting.
  const now = new Date(query.dataUpdatedAt);
  const late = open && (delivery.slot?.date ?? istToday(new Date(order.createdAt))) < istToday(now);
  const overdue = open && !late && delivery.slot && isOverdue(delivery.slot, now);
  const cancelledBy = order.statusHistory.find((change) => change.status === "cancelled")?.by;
  // These payment notices have their own call button, right where they ask to call.
  const callInNotice =
    payment.status === "rejected" || (payment.status === "collected" && (payment.utr || utr));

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
          <StaleNotice query={query} />
          {justPlaced && order.status === "placed" && (
            <Notice tone="success" icon={PartyPopper}>
              <strong>Your order is placed.</strong>{" "}
              {order.upiLink ? "Please pay below." : "We'll keep you posted here."}
            </Notice>
          )}
          {order.status === "cancelled" && (
            <Notice tone="error" icon={XCircle}>
              {cancelledBy === "customer" ? "You" : "The shop"} cancelled this order
              {order.cancelReason ? `: ${order.cancelReason}` : "."}
            </Notice>
          )}
          {canSendUtr(order) && <UpiPayment order={order} utr={utr} onUtr={setUtr} />}
          {payment.status === "collected" && !payment.utr && utr && (
            <Notice icon={Info}>
              This order has been paid, so your UTR number{" "}
              <span className="tabular font-semibold">{utr}</span> wasn't sent. If you also paid by
              UPI, please call the shop to get it back.
              <CallShop className="mt-3 flex w-fit" />
            </Notice>
          )}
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
            {overdue && (
              <p className="mt-1 text-sm">
                Not here yet? Please call the shop to ask when it's coming.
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
          <CancelOrder order={order} />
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
