import { CheckCircle2, Clock, PackageX, PartyPopper, RotateCcw, XCircle, Zap } from "lucide-react";
import { Link, useLocation, useParams } from "react-router";
import { formatPaise, type Order } from "#shared";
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
  const awaitingUpi =
    order.payment.method === "upi" &&
    order.payment.status === "pending" &&
    order.status !== "cancelled";

  return (
    <Page narrow className="grid gap-4">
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

      {justPlaced && (
        <Notice tone="success" icon={PartyPopper}>
          <strong>Your order is placed.</strong>{" "}
          {awaitingUpi ? "Please pay below to complete it." : "We'll keep you posted here."}
        </Notice>
      )}
      {order.status === "cancelled" && (
        <Notice tone="error" icon={XCircle}>
          This order was cancelled{order.cancelReason ? `: ${order.cancelReason}` : "."}
        </Notice>
      )}

      {awaitingUpi && <UpiPayment order={order} />}
      <PaymentNotice order={order} />

      <Panel title="Status">
        <OrderTimeline order={order} />
      </Panel>

      <Panel title="Delivery">
        <p className="flex items-center gap-1.5 font-semibold">
          {order.delivery.type === "express" ? (
            <>
              <Zap className="size-4 text-offer" aria-hidden /> Express delivery
            </>
          ) : order.delivery.slot ? (
            <>
              <Clock className="size-4 text-primary" aria-hidden />
              {formatDay(order.delivery.slot.date)}, {order.delivery.slot.label}
            </>
          ) : null}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          {order.address.name} · {formatPhone(order.address.phone)}
          <br />
          {formatAddress(order.address)}
        </p>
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

      <Panel title="Bill">
        <Bill amounts={order.amounts}>
          <BillRow label={PAYMENT_METHOD_LABEL[order.payment.method]}>
            {paymentStatusText(order.payment)}
          </BillRow>
          {order.payment.utr && <BillRow label="UTR">{order.payment.utr}</BillRow>}
        </Bill>
      </Panel>

      {order.payment.status !== "rejected" && <CallShop />}
      {order.canCancel && <CancelOrder order={order} />}
    </Page>
  );
}

const NOT_FOUND_ADVICE: Partial<Record<Order["status"], string>> = {
  delivered: "Please call the shop.",
  cancelled: "There's nothing to refund. If you did pay, please call the shop.",
};

function PaymentNotice({ order }: { order: Order }) {
  const { payment } = order;
  if (payment.refund?.status === "pending") {
    return (
      <Notice icon={RotateCcw}>
        We're sending your refund of {formatPaise(order.amounts.total)} back to your UPI account.
      </Notice>
    );
  }
  if (payment.refund?.status === "done") {
    return (
      <Notice tone="success" icon={CheckCircle2}>
        Your refund was sent
        {payment.refund.doneAt ? ` on ${formatDateTime(payment.refund.doneAt)}` : ""}.
        {payment.refund.note ? ` ${payment.refund.note}` : ""}
      </Notice>
    );
  }
  if (payment.method !== "upi") return null;
  if (payment.status === "submitted") {
    return (
      <Notice icon={Clock}>
        We got your UTR <span className="tabular font-semibold">{payment.utr}</span> and are
        checking the payment. Your order goes ahead in the meantime.
      </Notice>
    );
  }
  if (payment.status === "verified") {
    return (
      <Notice tone="success" icon={CheckCircle2}>
        Payment received. Thank you!
      </Notice>
    );
  }
  if (payment.status === "rejected") {
    return (
      <Notice tone="error" icon={XCircle}>
        We couldn't find your UPI payment.{" "}
        {NOT_FOUND_ADVICE[order.status] ??
          "Please call the shop, or pay when your order is delivered."}
        <CallShop className="mt-3 flex w-fit text-foreground" />
      </Notice>
    );
  }
  return null;
}
