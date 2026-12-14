import { ArrowLeft, Navigation, Phone, XCircle } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { toast } from "sonner";
import type { AdminOrder } from "#shared";
import { formatPaise } from "#shared";
import { LoadError, Notice, PageSpinner } from "@/components/states.tsx";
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
import { formatDateTime, formatPhone } from "@/lib/format.ts";
import { COLLECTED_VIA_LABEL, PAYMENT_METHOD_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/labels.ts";
import { ProductImage } from "../../shop/catalog/ProductCard.tsx";
import { OrderTimeline } from "../../shop/orders/OrderTimeline.tsx";
import { StatusBadge } from "../../shop/orders/StatusBadge.tsx";
import { AdminPage, Panel } from "../ui.tsx";
import { CancelDialog, dueText, geoLink, NextStepButton } from "./OrderActions.tsx";
import { useAdminOrder, useRejectPayment, useVerifyPayment } from "./queries.ts";
import { RefundDialog } from "./RefundsPage.tsx";

export function OrderDetailPage() {
  const { id = "" } = useParams();
  const query = useAdminOrder(id);
  const [cancelling, setCancelling] = useState(false);
  const [refunding, setRefunding] = useState(false);

  if (query.isPending) return <PageSpinner />;
  if (query.isError) return <LoadError error={query.error} onRetry={() => void query.refetch()} />;
  const order = query.data;
  const open = order.status !== "delivered" && order.status !== "cancelled";
  const geo = geoLink(order);

  return (
    <AdminPage
      title={order.orderNo}
      subtitle={`Placed ${formatDateTime(order.createdAt)}`}
      actions={
        <Button variant="ghost" size="sm" asChild>
          <Link to="/admin/orders">
            <ArrowLeft className="size-4" aria-hidden />
            Orders
          </Link>
        </Button>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={order.status} className="text-sm" />
        <span className="font-semibold">{dueText(order)}</span>
      </div>

      {order.status === "cancelled" && (
        <Notice tone="error" icon={XCircle}>
          Cancelled{order.cancelReason ? `: ${order.cancelReason}` : ""}
        </Notice>
      )}

      {open && (
        <div className="flex flex-wrap gap-2">
          <NextStepButton order={order} className="flex-1 sm:flex-none" />
          <Button
            variant="outline"
            className="border-destructive/40 text-destructive hover:bg-destructive/5 hover:text-destructive"
            onClick={() => setCancelling(true)}
          >
            Cancel order
          </Button>
          <CancelDialog order={order} open={cancelling} onOpenChange={setCancelling} />
        </div>
      )}

      <PaymentPanel order={order} />

      {order.payment.refund && (
        <Panel title="Refund">
          {order.payment.refund.status === "pending" ? (
            <div className="grid gap-3">
              <p>
                Send{" "}
                <span className="tabular font-semibold">{formatPaise(order.amounts.total)}</span>{" "}
                back to the customer by UPI, then mark it done.
              </p>
              <Button className="justify-self-start" onClick={() => setRefunding(true)}>
                Mark refund sent
              </Button>
              <RefundDialog order={order} open={refunding} onOpenChange={setRefunding} />
            </div>
          ) : (
            <p>
              Sent
              {order.payment.refund.doneAt ? ` ${formatDateTime(order.payment.refund.doneAt)}` : ""}
              {order.payment.refund.note ? ` · ${order.payment.refund.note}` : ""}
            </p>
          )}
        </Panel>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Customer">
          <p className="font-semibold">{order.customer.name || "No name given"}</p>
          {order.customer.phone && (
            <p className="tabular text-sm text-muted-foreground">
              {formatPhone(order.customer.phone)}
            </p>
          )}
          <p className="mt-3 text-sm">
            Deliver to <span className="font-semibold">{order.address.name}</span>
            {order.address.phone && ` · ${formatPhone(order.address.phone)}`}
            <br />
            {order.address.line1}
            {order.address.landmark ? `, ${order.address.landmark}` : ""} – {order.address.pincode}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {order.address.phone && (
              <Button variant="outline" size="sm" asChild>
                <a href={`tel:${order.address.phone}`}>
                  <Phone className="size-4" aria-hidden />
                  Call
                </a>
              </Button>
            )}
            {geo && (
              <Button variant="outline" size="sm" asChild>
                <a href={geo}>
                  <Navigation className="size-4" aria-hidden />
                  Navigate
                </a>
              </Button>
            )}
          </div>
        </Panel>
        <Panel title="Status">
          <OrderTimeline order={order} />
        </Panel>
      </div>

      <Panel title={`Items (${order.items.length})`}>
        <ul className="grid gap-3">
          {order.items.map((item) => (
            <li key={item.variantId} className="flex items-center gap-3">
              <ProductImage
                src={item.image ?? undefined}
                alt=""
                className="size-12 shrink-0 rounded-lg border"
              />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{item.name}</p>
                <p className="text-sm text-muted-foreground">{item.variantLabel}</p>
              </div>
              <p className="tabular text-right">
                <span className="text-lg font-bold">× {item.qty}</span>
                <span className="block text-sm text-muted-foreground">
                  {formatPaise(item.price * item.qty)}
                </span>
              </p>
            </li>
          ))}
        </ul>
        <dl className="tabular mt-4 grid gap-1.5 border-t pt-3 text-sm">
          <Row label="Items total" value={formatPaise(order.amounts.subtotal)} />
          <Row label="Delivery fee" value={formatPaise(order.amounts.deliveryFee)} />
          {order.amounts.expressFee > 0 && (
            <Row label="Express" value={formatPaise(order.amounts.expressFee)} />
          )}
          <div className="flex justify-between text-base font-bold">
            <dt>Total</dt>
            <dd>{formatPaise(order.amounts.total)}</dd>
          </div>
        </dl>
      </Panel>
    </AdminPage>
  );
}

function PaymentPanel({ order }: { order: AdminOrder }) {
  const { payment } = order;
  const verify = useVerifyPayment();
  const reject = useRejectPayment();

  return (
    <Panel title="Payment">
      <dl className="grid gap-1.5 text-sm">
        <Row label="Method" value={PAYMENT_METHOD_LABEL[payment.method]} />
        <Row
          label="Status"
          value={
            payment.collectedVia
              ? `Collected: ${COLLECTED_VIA_LABEL[payment.collectedVia]}`
              : PAYMENT_STATUS_LABEL[payment.status]
          }
        />
        {payment.utr && <Row label="UTR" value={payment.utr} />}
      </dl>

      {payment.status === "submitted" && (
        <div className="mt-4 grid gap-2">
          <p className="text-sm">
            Check your bank or UPI app for{" "}
            <span className="tabular font-semibold">{formatPaise(order.amounts.total)}</span> with
            UTR <span className="tabular font-semibold">{payment.utr}</span>.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={verify.isPending || reject.isPending}
              onClick={() =>
                verify.mutate(order.id, {
                  onSuccess: () => toast.success("Payment marked as received"),
                })
              }
            >
              Money received
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" disabled={verify.isPending || reject.isPending}>
                  Not received
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Payment not found?</AlertDialogTitle>
                  <AlertDialogDescription>
                    The customer is told we couldn't find it. They can't send another UTR; collect
                    the money on delivery, or cancel the order.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Go back</AlertDialogCancel>
                  <AlertDialogAction onClick={() => reject.mutate(order.id)}>
                    Mark not received
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      )}
    </Panel>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}
