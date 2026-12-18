import { ArrowLeft, Navigation, Phone, XCircle } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { toast } from "sonner";
import { type AdminOrder, formatPaise } from "#shared";
import { Bill, BillRow } from "@/components/bill.tsx";
import { Panel } from "@/components/page.tsx";
import { Notice, QueryState } from "@/components/states.tsx";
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
import { formatAddress, formatDateTime, formatPhone } from "@/lib/format.ts";
import { PAYMENT_METHOD_LABEL, paymentStatusText } from "@/lib/labels.ts";
import { ProductImage } from "../../shop/catalog/ProductCard.tsx";
import { OrderTimeline } from "../../shop/orders/OrderTimeline.tsx";
import { StatusBadge } from "../../shop/orders/StatusBadge.tsx";
import { AdminPage } from "../ui.tsx";
import { CancelDialog, dueText, geoLink, NextStepButton } from "./OrderActions.tsx";
import { useAdminOrder, useRejectPayment, useVerifyPayment } from "./queries.ts";
import { RefundDialog } from "./RefundsPage.tsx";

export function OrderDetailPage() {
  const { id = "" } = useParams();
  const query = useAdminOrder(id);
  const [cancelling, setCancelling] = useState(false);
  const [refunding, setRefunding] = useState(false);

  if (!query.data) return <QueryState query={query} />;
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
            {formatAddress(order.address)}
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
        <ul className="mb-4 grid gap-3 border-b pb-4">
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
        <Bill amounts={order.amounts} />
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
        <BillRow label="Method">{PAYMENT_METHOD_LABEL[payment.method]}</BillRow>
        <BillRow label="Status">{paymentStatusText(payment)}</BillRow>
        {payment.utr && <BillRow label="UTR">{payment.utr}</BillRow>}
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
