import { CheckCircle2 } from "lucide-react";
import { Link } from "react-router";
import { formatPaise } from "#shared";
import { EmptyState, QueryState } from "@/components/states.tsx";
import { formatPhone } from "@/lib/format.ts";
import { AdminPage } from "../ui.tsx";
import { useRefunds } from "./queries.ts";
import { RefundButton } from "./RefundButton.tsx";

/** Cancelled orders whose UPI payment the admin has to send back by hand. */
export function RefundsPage() {
  const query = useRefunds();
  return (
    <AdminPage
      title="Refunds"
      subtitle="Cancelled orders that were paid by UPI. Send the money back, then mark it done."
    >
      <QueryState query={query}>
        {query.data?.items.length ? (
          <ul className="grid gap-3">
            {query.data.items.map((order) => (
              <li key={order.id} className="grid gap-2 rounded-xl border bg-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link to={`/admin/orders/${order.id}`} className="font-semibold hover:underline">
                    {order.orderNo}
                  </Link>
                  <span className="tabular text-lg font-bold">
                    {formatPaise(order.amounts.total)}
                  </span>
                </div>
                <p className="text-sm">
                  {order.customer.name} ·{" "}
                  <a className="underline" href={`tel:${order.customer.phone}`}>
                    {formatPhone(order.customer.phone)}
                  </a>
                </p>
                <p className="tabular text-sm text-muted-foreground">
                  Customer's UTR: {order.payment.utr ?? "–"}
                </p>
                {order.payment.status === "submitted" && (
                  <p className="text-sm font-semibold text-offer">
                    Not checked yet. Make sure this payment reached you before you send it back.
                  </p>
                )}
                <RefundButton order={order} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={CheckCircle2} art="all-done" title="No refunds to send" />
        )}
      </QueryState>
    </AdminPage>
  );
}
