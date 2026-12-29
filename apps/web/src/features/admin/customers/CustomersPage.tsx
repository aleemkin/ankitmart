import { Users } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import type { Customer } from "#shared";
import { ConfirmDialog } from "@/components/confirm-dialog.tsx";
import { EmptyState, QueryState, ShowMore } from "@/components/states.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { formatDate, formatPhone, plural } from "@/lib/format.ts";
import { AdminPage, LIST, SearchInput } from "../ui.tsx";
import { useBlockCustomer, useCustomers } from "./queries.ts";

export function CustomersPage() {
  const [q, setQ] = useState("");
  const search = useDeferredValue(q.trim());
  const query = useCustomers(search);
  const customers = query.data?.items ?? [];

  return (
    <AdminPage title="Customers" subtitle={query.data && plural(query.data.total, "customer")}>
      <SearchInput
        label="Search customers"
        placeholder="Search by name or phone"
        value={q}
        onChange={setQ}
      />
      <QueryState query={query}>
        {customers.length === 0 ? (
          <EmptyState
            icon={Users}
            art={search ? "no-results" : "empty-box"}
            title={search ? "No customers match" : "No customers yet"}
          />
        ) : (
          <ul className={LIST}>
            {customers.map((c) => (
              <li key={c.id} className="flex items-center gap-3 p-3">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    {c.name || "No name yet"}
                    {c.isBlocked && <Badge variant="secondary">Blocked</Badge>}
                  </p>
                  <p className="tabular text-sm text-muted-foreground">
                    <a href={`tel:${c.phone}`} className="underline-offset-2 hover:underline">
                      {formatPhone(c.phone)}
                    </a>
                    {" · "}
                    {c.orderCount > 0 ? (
                      <Link
                        to={`/admin/orders?q=${c.phone.replace("+91", "")}`}
                        className="underline underline-offset-2"
                      >
                        {plural(c.orderCount, "order")}
                      </Link>
                    ) : (
                      plural(0, "order")
                    )}
                    {` · since ${formatDate(c.createdAt)}`}
                  </p>
                </div>
                <BlockButton customer={c} />
              </li>
            ))}
          </ul>
        )}
      </QueryState>
      <ShowMore query={query} />
    </AdminPage>
  );
}

function BlockButton({ customer: { id, name, phone, isBlocked } }: { customer: Customer }) {
  const block = useBlockCustomer();
  if (isBlocked) {
    return (
      <Button
        variant="outline"
        size="sm"
        disabled={block.isPending}
        onClick={() =>
          block.mutate(
            { id, isBlocked: false },
            { onSuccess: () => toast.success("Customer unblocked") },
          )
        }
      >
        Unblock
      </Button>
    );
  }
  return (
    <ConfirmDialog
      trigger={
        <Button variant="ghost" size="sm" className="text-destructive">
          Block
        </Button>
      }
      title={`Block ${name || formatPhone(phone)}?`}
      description="They're logged out at once and can't log in or order until you unblock them. Open orders stay, but they can't see, pay or cancel them. Deliver or cancel those yourself: tap their number of orders to see them."
      confirm="Block"
      onConfirm={async () => {
        await block.mutateAsync({ id, isBlocked: true });
        toast.success("Customer blocked");
      }}
    />
  );
}
