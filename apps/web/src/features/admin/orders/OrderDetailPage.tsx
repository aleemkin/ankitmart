import { XCircle } from "lucide-react";
import { useState } from "react";
import { useLocation, useParams } from "react-router";
import { toast } from "sonner";
import { type AdminOrder, formatPaise, OPEN_STATUSES, UPI_SENT } from "#shared";
import { Bill } from "@/components/bill.tsx";
import { ConfirmDialog } from "@/components/confirm-dialog.tsx";
import { Panel } from "@/components/page.tsx";
import { Notice, QueryState } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { formatAddress, formatDateTime, formatPhone } from "@/lib/format.ts";
import { ProductImage } from "../../shop/catalog/ProductCard.tsx";
import { OrderTimeline } from "../../shop/orders/OrderTimeline.tsx";
import { StatusBadge } from "../../shop/orders/StatusBadge.tsx";
import { AdminPage, BackLink } from "../ui.tsx";
import { ContactButtons } from "./ContactButtons.tsx";
import { NextStepButton } from "./NextStepButton.tsx";
import { dueText, REFUND_TO, unitCount } from "./order-text.ts";
import { PaymentPanel } from "./PaymentPanel.tsx";
import { useAdminOrder, useSetOrderStatus } from "./queries.ts";
import { RefundButton } from "./RefundButton.tsx";

export function OrderDetailPage() {
  const { id = "" } = useParams();
  const listSearch = (useLocation().state as { search?: string } | null)?.search ?? "";
  const query = useAdminOrder(id);
  if (!query.data) return <QueryState query={query} />;
  const order = query.data;
  const { address, customer, payment } = order;
  const open = OPEN_STATUSES.includes(order.status);
  const cancelledBy = order.statusHistory.find((s) => s.status === "cancelled")?.by;

  const amount = <span className="tabular font-semibold">{formatPaise(order.amounts.total)}</span>;

  return (
    <AdminPage
      title={order.orderNo}
      subtitle={`Placed ${formatDateTime(order.createdAt)}`}
      actions={<BackLink to={`/admin/orders${listSearch}`}>Orders</BackLink>}
    >
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={order.status} className="text-sm" />
        <span className="font-semibold">{dueText(order)}</span>
      </div>

      {order.status === "cancelled" && (
        <Notice tone="error" icon={XCircle}>
          Cancelled by {cancelledBy === "customer" ? "the customer" : "you"}
          {order.cancelReason ? `: ${order.cancelReason}` : ""}
        </Notice>
      )}

      {open && (
        <div className="flex flex-wrap gap-2">
          <NextStepButton order={order} className="flex-1 sm:flex-none" />
          <CancelOrder order={order} />
        </div>
      )}

      <PaymentPanel order={order} />

      {payment.refund && (
        <Panel title="Refund">
          {payment.refund.status === "pending" ? (
            <div className="grid gap-3">
              {payment.status === "submitted" ? (
                <p>
                  Check the payment above first. If the money reached you, send {amount} back to the
                  customer by UPI, then tap Mark refund sent. If it didn't, tap Not received: no
                  refund is due.
                </p>
              ) : (
                <p>Send {amount} back to the customer by UPI, then tap Mark refund sent.</p>
              )}
              <p className="text-sm text-muted-foreground">{REFUND_TO}</p>
              <RefundButton order={order} />
            </div>
          ) : (
            <p>
              Sent
              {payment.refund.doneAt ? ` ${formatDateTime(payment.refund.doneAt)}` : ""}
              {payment.refund.note ? ` · ${payment.refund.note}` : ""}
            </p>
          )}
        </Panel>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Customer">
          <p className="font-semibold">{customer.name || "No name given"}</p>
          {customer.phone && (
            <p className="tabular text-sm text-muted-foreground">{formatPhone(customer.phone)}</p>
          )}
          {customer.id ? (
            <>
              <p className="mt-3 text-sm">
                Deliver to <span className="font-semibold">{address.name}</span>
                {address.phone && ` · ${formatPhone(address.phone)}`}
                <br />
                {formatAddress(address)}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <ContactButtons address={address} />
              </div>
            </>
          ) : (
            <p className="mt-3 text-sm">
              This customer deleted their account, so their name, phone and address were removed.
            </p>
          )}
        </Panel>
        <Panel title="Status">
          <OrderTimeline order={order} />
        </Panel>
      </div>

      <Panel title={`Items (${unitCount(order)})`}>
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

/** Cancelling needs a reason, which the customer sees. Stock goes back at once. */
function CancelOrder({ order }: { order: AdminOrder }) {
  const { method, status: paid } = order.payment;
  const setStatus = useSetOrderStatus();
  const [reason, setReason] = useState("");
  return (
    <ConfirmDialog
      trigger={
        <Button
          variant="outline"
          className="border-destructive/40 text-destructive hover:bg-destructive/5 hover:text-destructive"
        >
          Cancel order
        </Button>
      }
      title={`Cancel ${order.orderNo}?`}
      description={`The items go back in stock and the customer is told. You can't undo this.${
        UPI_SENT.includes(paid)
          ? " The UPI payment will show under Refunds."
          : method === "upi" && paid === "pending"
            ? " The customer hasn't sent a UTR. If they may have paid already, call them first: no refund will be listed."
            : ""
      }`}
      keep="Keep order"
      confirm="Cancel order"
      disabled={!reason.trim()}
      onConfirm={async () => {
        await setStatus.mutateAsync({ id: order.id, status: "cancelled", reason: reason.trim() });
        toast.success(`${order.orderNo} cancelled`);
      }}
    >
      <Textarea
        aria-label="Reason, shown to the customer"
        placeholder="Reason, shown to the customer"
        maxLength={200}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      />
    </ConfirmDialog>
  );
}
