import { Inbox, X } from "lucide-react";
import { useSearchParams } from "react-router";
import { ORDER_STATUSES } from "#shared";
import { EmptyState, QueryState, ShowMore } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { plural } from "@/lib/format.ts";
import { ORDER_STATUS_LABEL } from "@/lib/labels.ts";
import { cn } from "@/lib/utils.ts";
import { AdminPage } from "../ui.tsx";
import { AdminOrderCard } from "./AdminOrderCard.tsx";
import { useAdminOrders } from "./queries.ts";

export function OrdersPage() {
  // Filters live in the address, so Back returns to the same list.
  const [params, setParams] = useSearchParams();
  const status = ORDER_STATUSES.find((s) => s === params.get("status"));
  const date = params.get("date") ?? undefined;
  const query = useAdminOrders({ status, date });

  const set = (key: string, value: string | undefined) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };
  const orders = query.data?.items ?? [];

  return (
    <AdminPage title="Orders" subtitle={query.data && plural(query.data.total, "order")}>
      <div className="grid gap-3">
        <fieldset className="-mx-4 flex min-w-0 gap-2 overflow-x-auto px-4 pb-1">
          <legend className="sr-only">Status</legend>
          {[undefined, ...ORDER_STATUSES].map((s) => (
            <button
              key={s ?? "all"}
              type="button"
              aria-pressed={status === s}
              onClick={() => set("status", s)}
              className={cn(
                "h-9 shrink-0 rounded-full border px-3 text-sm font-semibold transition-colors",
                status === s
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-card hover:bg-accent",
              )}
            >
              {s ? ORDER_STATUS_LABEL[s] : "All"}
            </button>
          ))}
        </fieldset>
        <div className="flex items-center gap-2">
          <label htmlFor="order-date" className="text-sm font-semibold">
            Delivery date
          </label>
          <Input
            id="order-date"
            type="date"
            className="w-auto"
            value={date ?? ""}
            onChange={(e) => set("date", e.target.value || undefined)}
          />
          {date && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Clear date"
              onClick={() => set("date", undefined)}
            >
              <X className="size-4" />
            </Button>
          )}
        </div>
      </div>

      <QueryState query={query}>
        {orders.length === 0 ? (
          <EmptyState icon={Inbox} art="empty-box" title="No orders here" />
        ) : (
          <ul className="grid gap-3">
            {orders.map((order) => (
              <li key={order.id}>
                <AdminOrderCard order={order} actions={false} />
              </li>
            ))}
          </ul>
        )}
      </QueryState>
      <ShowMore query={query} />
    </AdminPage>
  );
}
