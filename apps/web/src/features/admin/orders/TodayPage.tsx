import { PartyPopper } from "lucide-react";
import { EmptyState, LoadError, PageSpinner } from "@/components/states.tsx";
import { formatDay } from "@/lib/format.ts";
import { istToday } from "@/lib/time.ts";
import { AdminPage } from "../ui.tsx";
import { AdminOrderCard } from "./OrderActions.tsx";
import { useTodaysDeliveries } from "./queries.ts";

/** What to deliver now: Express first, then by slot, with anything left over from earlier days. */
export function TodayPage() {
  const query = useTodaysDeliveries();
  const items = query.data?.items ?? [];
  const toCollect = items
    .filter((o) => o.payment.method === "cod" && o.payment.status === "pending")
    .reduce((sum, o) => sum + o.amounts.total, 0);

  return (
    <AdminPage
      title="Today's deliveries"
      subtitle={`${formatDay(istToday())} · ${items.length} open ${items.length === 1 ? "order" : "orders"}${toCollect ? ` · ₹${toCollect / 100} to collect` : ""}`}
    >
      {query.isPending ? (
        <PageSpinner />
      ) : query.isError ? (
        <LoadError error={query.error} onRetry={() => void query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState icon={PartyPopper} art="all-done" title="All done for today">
          New orders show up here by themselves.
        </EmptyState>
      ) : (
        <ul className="grid gap-3">
          {items.map((order) => (
            <li key={order.id}>
              <AdminOrderCard order={order} />
            </li>
          ))}
        </ul>
      )}
    </AdminPage>
  );
}
