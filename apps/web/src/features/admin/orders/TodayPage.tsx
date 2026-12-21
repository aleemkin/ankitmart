import { PartyPopper } from "lucide-react";
import { formatPaise } from "#shared";
import { EmptyState, QueryState } from "@/components/states.tsx";
import { formatDay, plural } from "@/lib/format.ts";
import { istToday } from "@/lib/time.ts";
import { AdminPage } from "../ui.tsx";
import { AdminOrderCard } from "./AdminOrderCard.tsx";
import { toCollect } from "./order-text.ts";
import { useTodaysDeliveries } from "./queries.ts";

/** What to deliver now: Express first, then by slot, with anything left over from earlier days. */
export function TodayPage() {
  const query = useTodaysDeliveries();
  const items = query.data?.items ?? [];
  const cash = items.filter(toCollect).reduce((sum, order) => sum + order.amounts.total, 0);

  return (
    <AdminPage
      title="Today's deliveries"
      subtitle={[
        formatDay(istToday()),
        plural(items.length, "open order"),
        cash > 0 && `${formatPaise(cash)} to collect`,
      ]
        .filter(Boolean)
        .join(" · ")}
    >
      <QueryState query={query}>
        {items.length === 0 ? (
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
      </QueryState>
    </AdminPage>
  );
}
