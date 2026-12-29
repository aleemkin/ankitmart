import {
  CalendarClock,
  ChevronRight,
  CreditCard,
  type LucideIcon,
  PartyPopper,
  RotateCcw,
} from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { formatPaise } from "#shared";
import { EmptyState, QueryState, StaleNotice } from "@/components/states.tsx";
import { formatDay, plural } from "@/lib/format.ts";
import { istToday } from "@/lib/time.ts";
import { AdminPage } from "../ui.tsx";
import { AdminOrderCard } from "./AdminOrderCard.tsx";
import { toCollect } from "./order-text.ts";
import { useRefunds, useTodaysDeliveries, useUnsettledPayments } from "./queries.ts";

const DAY_MS = 24 * 60 * 60 * 1000;

/** What to deliver now: Express first, then by slot, with anything left over from earlier days. */
export function TodayPage() {
  const query = useTodaysDeliveries();
  const refunds = useRefunds();
  const unsettled = useUnsettledPayments();
  const items = query.data?.items ?? [];
  const toRefund = refunds.data?.items.length ?? 0;
  // One that wasn't found may never be paid, so it's only in the list, not counted here for ever.
  const toCheck = unsettled.data?.items.filter((o) => o.payment.status === "submitted").length ?? 0;
  const tomorrow = query.data?.tomorrow ?? 0;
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
      {/* A count that couldn't load would look like nothing to do. */}
      <StaleNotice
        query={{
          isRefetchError: Boolean(
            query.data && (query.isError || refunds.isError || unsettled.isError),
          ),
        }}
      />
      {toRefund > 0 && (
        <MoreWork to="/admin/refunds" icon={RotateCcw}>
          {plural(toRefund, "refund")} to send
        </MoreWork>
      )}
      {toCheck > 0 && (
        <MoreWork to="/admin/unsettled" icon={CreditCard}>
          {plural(toCheck, "UPI payment")} to check
        </MoreWork>
      )}
      {tomorrow > 0 && (
        <MoreWork
          to={`/admin/orders?date=${istToday(new Date(Date.now() + DAY_MS))}`}
          icon={CalendarClock}
        >
          {plural(tomorrow, "order")} for tomorrow
        </MoreWork>
      )}
      <QueryState query={query}>
        {items.length === 0 ? (
          <EmptyState icon={PartyPopper} art="all-done" title="All done for today">
            New orders for today show up here by themselves.
          </EmptyState>
        ) : (
          <ul className="grid gap-3">
            {items.map((order) => (
              <li key={order.id}>
                <AdminOrderCard order={order} from="Today" />
              </li>
            ))}
          </ul>
        )}
      </QueryState>
    </AdminPage>
  );
}

/** A line above the deliveries for work that isn't in the list. */
function MoreWork({
  to,
  icon: Icon,
  children,
}: {
  to: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <Link
      to={to}
      className="flex items-center gap-2 rounded-xl border bg-card px-4 py-3 text-sm hover:bg-accent/40 focus-ring"
    >
      <Icon className="size-4 text-muted-foreground" aria-hidden />
      <span className="flex-1">{children}</span>
      <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
    </Link>
  );
}
