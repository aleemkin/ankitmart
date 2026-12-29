import { Clock, MessageSquareText, Zap } from "lucide-react";
import { useParams } from "react-router";
import { formatPaise, OPEN_STATUSES } from "#shared";
import { Bill } from "@/components/bill.tsx";
import { OrderTimeline } from "@/components/order-timeline.tsx";
import { Panel } from "@/components/page.tsx";
import { ProductImage } from "@/components/product-image.tsx";
import { QueryState, StaleNotice } from "@/components/states.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { formatAddress, formatDateTime, formatPhone } from "@/lib/format.ts";
import { AdminPage, BackLink, isWrongLink, NotFound } from "../ui.tsx";
import { CancelOrder } from "./CancelOrder.tsx";
import { ContactButtons } from "./ContactButtons.tsx";
import { Fact, StatusFact } from "./Fact.tsx";
import { NextStepButton } from "./NextStepButton.tsx";
import { dueText, REFUND_TO, REFUND_TO_DELETED, unitCount } from "./order-text.ts";
import { PaymentPanel } from "./PaymentPanel.tsx";
import { useAdminOrder } from "./queries.ts";
import { RefundButton } from "./RefundButton.tsx";

export function OrderDetailPage() {
  const { id = "" } = useParams();
  const query = useAdminOrder(id);
  if (isWrongLink(query.error)) {
    return (
      <NotFound title="Order not found" to="/admin/orders" link="Orders">
        The link may be incomplete. Search for the order number under Orders.
      </NotFound>
    );
  }
  if (!query.data) return <QueryState query={query} />;
  const order = query.data;
  const { address, customer, payment } = order;
  const open = OPEN_STATUSES.includes(order.status);
  const cancelledBy = order.statusHistory.find((s) => s.status === "cancelled")?.by;

  const amount = <span className="tabular">{formatPaise(order.amounts.total)}</span>;

  return (
    <AdminPage
      title={order.orderNo}
      subtitle={`Placed ${formatDateTime(order.createdAt)}`}
      actions={<BackLink to="/admin/orders">Orders</BackLink>}
    >
      <StaleNotice query={query} />
      <div className="grid gap-1.5">
        <StatusFact status={order.status} />
        <Fact icon={order.delivery.type === "express" ? Zap : Clock}>{dueText(order)}</Fact>
        {order.status === "cancelled" && (
          <Fact icon={MessageSquareText}>
            Cancelled by {cancelledBy === "customer" ? "the customer" : "you"}
            {order.cancelReason ? `: ${order.cancelReason}` : ""}
          </Fact>
        )}
      </div>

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
              <p className="text-sm text-muted-foreground">
                {customer.id ? REFUND_TO : REFUND_TO_DELETED}
              </p>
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
          <p className="flex flex-wrap items-center gap-2 font-semibold">
            {customer.name || "No name given"}
            {customer.isBlocked && <Badge variant="secondary">Blocked</Badge>}
          </p>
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
