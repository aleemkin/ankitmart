import { CheckCircle2 } from "lucide-react";
import { Link } from "react-router";
import { formatPaise } from "#shared";
import { EmptyState, QueryState, StaleNotice } from "@/components/states.tsx";
import { formatPhone } from "@/lib/format.ts";
import { AdminPage, useOpenedFrom } from "../ui.tsx";
import { REFUND_TO, REFUND_TO_DELETED } from "./order-text.ts";
import { useRefunds } from "./queries.ts";
import { RefundButton } from "./RefundButton.tsx";

/** Cancelled orders whose UPI payment the admin has to send back by hand. */
export function RefundsPage() {
  const query = useRefunds();
  const openedFrom = useOpenedFrom("Refunds");
  return (
    <AdminPage
      title="Refunds"
      subtitle="Cancelled orders with a UPI payment. Send the money back, then tap Mark refund sent."
    >
      <StaleNotice query={query} />
      <QueryState query={query}>
        {query.data?.items.length ? (
          <div className="grid gap-3">
            <p className="text-sm">{REFUND_TO}</p>
            <ul className="grid gap-3">
              {query.data.items.map((order) => (
                <li key={order.id} className="grid gap-2 rounded-xl border bg-card p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      to={`/admin/orders/${order.id}`}
                      state={openedFrom}
                      className="font-semibold hover:underline"
                    >
                      {order.orderNo}
                    </Link>
                    <span className="tabular">{formatPaise(order.amounts.total)}</span>
                  </div>
                  <p className="text-sm">
                    {order.customer.name}
                    {order.customer.phone && (
                      <>
                        {" "}
                        ·{" "}
                        <a className="underline" href={`tel:${order.customer.phone}`}>
                          {formatPhone(order.customer.phone)}
                        </a>
                      </>
                    )}
                  </p>
                  {!order.customer.id && <p className="text-sm">{REFUND_TO_DELETED}</p>}
                  <p className="tabular text-sm text-muted-foreground">
                    Customer's UTR: {order.payment.utr ?? "–"}
                  </p>
                  {order.payment.status === "submitted" && (
                    <p className="text-sm text-muted-foreground">
                      Not checked yet. Make sure this payment reached you before you send it back.
                      If it didn't, open the order and tap Not received.
                    </p>
                  )}
                  <RefundButton order={order} />
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <EmptyState icon={CheckCircle2} art="all-done" title="No refunds to send" />
        )}
      </QueryState>
    </AdminPage>
  );
}
