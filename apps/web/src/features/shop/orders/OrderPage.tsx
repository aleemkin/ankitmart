import { CheckCircle2, Clock, PackageX, PartyPopper, RotateCcw, XCircle, Zap } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useParams } from "react-router";
import { toast } from "sonner";
import type { Order } from "#shared";
import { formatPaise } from "#shared";
import { Page, PageHeader } from "@/components/page.tsx";
import { EmptyState, LoadError, Notice, PageSpinner } from "@/components/states.tsx";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { formatDateTime, formatDay } from "@/lib/format.ts";
import { COLLECTED_VIA_LABEL, PAYMENT_METHOD_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/labels.ts";
import { ProductImage } from "../catalog/ProductCard.tsx";
import { OrderTimeline } from "./OrderTimeline.tsx";
import { useCancelOrder, useOrder } from "./queries.ts";
import { StatusBadge } from "./StatusBadge.tsx";
import { UpiPayment } from "./UpiPayment.tsx";

export function OrderPage() {
  const { id = "" } = useParams();
  const query = useOrder(id);
  const justPlaced = (useLocation().state as { placed?: boolean } | null)?.placed;

  if (query.isPending) return <PageSpinner />;
  if (query.isError) {
    return query.error.status === 404 ? (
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
    ) : (
      <LoadError error={query.error} onRetry={() => void query.refetch()} />
    );
  }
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

      <Section title="Status">
        <OrderTimeline order={order} />
      </Section>

      <Section title="Delivery">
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
          {order.address.name} · {order.address.phone.replace(/^\+91/, "")}
          <br />
          {order.address.line1}
          {order.address.landmark ? `, ${order.address.landmark}` : ""} – {order.address.pincode}
        </p>
      </Section>

      <Section title={`Items (${order.items.length})`}>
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
      </Section>

      <Section title="Bill">
        <dl className="tabular grid gap-2 text-sm">
          <Row label="Items total" value={formatPaise(order.amounts.subtotal)} />
          <Row
            label="Delivery fee"
            value={
              order.amounts.deliveryFee === 0 ? "Free" : formatPaise(order.amounts.deliveryFee)
            }
          />
          {order.amounts.expressFee > 0 && (
            <Row label="Express delivery" value={formatPaise(order.amounts.expressFee)} />
          )}
          <div className="flex justify-between border-t pt-2 text-base font-bold">
            <dt>Total</dt>
            <dd>{formatPaise(order.amounts.total)}</dd>
          </div>
          <Row
            label={PAYMENT_METHOD_LABEL[order.payment.method]}
            value={
              order.payment.collectedVia
                ? `Paid: ${COLLECTED_VIA_LABEL[order.payment.collectedVia]}`
                : PAYMENT_STATUS_LABEL[order.payment.status]
            }
          />
          {order.payment.utr && <Row label="UTR" value={order.payment.utr} />}
        </dl>
      </Section>

      {order.canCancel && <CancelOrder order={order} />}
    </Page>
  );
}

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
  if (payment.method !== "upi" || order.status === "cancelled") return null;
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
        We couldn't find your UPI payment. Please call the shop, or pay when your order is
        delivered.
      </Notice>
    );
  }
  return null;
}

function CancelOrder({ order }: { order: Order }) {
  const cancel = useCancelOrder(order.id);
  const [reason, setReason] = useState("");
  const paid = order.payment.status === "submitted" || order.payment.status === "verified";

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="outline"
          className="w-full border-destructive/40 text-destructive hover:bg-destructive/5 hover:text-destructive"
        >
          Cancel order
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Cancel order {order.orderNo}?</AlertDialogTitle>
          <AlertDialogDescription>
            {paid ? "We'll send your UPI payment back to you." : "You can't undo this."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <Textarea
          aria-label="Reason (optional)"
          placeholder="Reason (optional)"
          maxLength={200}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <AlertDialogFooter>
          <AlertDialogCancel>Keep order</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-white hover:bg-destructive/90"
            disabled={cancel.isPending}
            onClick={() =>
              cancel.mutate(reason.trim() || undefined, {
                onSuccess: () => toast.success("Your order was cancelled"),
              })
            }
          >
            Cancel order
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border bg-card p-4">
      <h2 className="mb-3 text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right">{value}</dd>
    </div>
  );
}
