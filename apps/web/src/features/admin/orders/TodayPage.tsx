import { ChevronRight, PartyPopper, RotateCcw } from "lucide-react";
import { Link } from "react-router";
import { formatPaise } from "#shared";
import { EmptyState, QueryState } from "@/components/states.tsx";
import { formatDay, plural } from "@/lib/format.ts";
import { istToday } from "@/lib/time.ts";
import { AdminPage } from "../ui.tsx";
import { AdminOrderCard } from "./AdminOrderCard.tsx";
import { toCollect } from "./order-text.ts";
import { useRefunds, useTodaysDeliveries } from "./queries.ts";

/** What to deliver now: Express first, then by slot, with anything left over from earlier days. */
export function TodayPage() {
  const query = useTodaysDeliveries();
  const refunds = useRefunds().data?.items.length ?? 0;
  const items = query.data?.items ?? [];
  const cash = items.filter(toCollect).reduce((sum, order) => sum + order.amounts.total, 0);

  return (
    <AdminPage
      title="Today's deliveries"
      subtitle={[
        formatDay(istToday()),
        query.data && plural(items.length, "open order"),
        cash > 0 && `${formatPaise(cash)} to collect`,
      ]
        .filter(Boolean)
        .join(" · ")}
    >
      {refunds > 0 && (
        <Link
          to="/admin/refunds"
          className="flex items-center gap-2 rounded-xl border bg-card px-4 py-3 text-sm hover:bg-accent/40 focus-ring"
        >
          <RotateCcw className="size-4 text-muted-foreground" aria-hidden />
          <span className="flex-1">{plural(refunds, "refund")} to send</span>
          <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
        </Link>
      )}
      <QueryState query={query}>
        {items.length === 0 ? (
          <EmptyState icon={PartyPopper} art="all-done" title="All done for today">
            New orders for today show up here by themselves. Orders for tomorrow are under Orders.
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
      </QueryState>
    </AdminPage>
  );
}
