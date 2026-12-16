import { Search, Users } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { toast } from "sonner";
import type { Customer } from "#shared";
import { EmptyState, LoadError, PageSpinner } from "@/components/states.tsx";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { formatDate, formatPhone, plural } from "@/lib/format.ts";
import { AdminPage } from "../ui.tsx";
import { useBlockCustomer, useCustomers } from "./queries.ts";

export function CustomersPage() {
  const [q, setQ] = useState("");
  const search = useDeferredValue(q.trim());
  const query = useCustomers(search);
  const customers = query.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <AdminPage
      title="Customers"
      subtitle={query.data ? plural(query.data.pages[0]?.total ?? 0, "customer") : undefined}
    >
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          aria-label="Search customers"
          placeholder="Search by name or phone"
          className="pl-10"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      {query.isPending ? (
        <PageSpinner />
      ) : query.isError ? (
        <LoadError error={query.error} onRetry={() => void query.refetch()} />
      ) : customers.length === 0 ? (
        <EmptyState
          icon={Users}
          art={search ? "no-results" : "empty-box"}
          title={search ? "No customers match" : "No customers yet"}
        />
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border bg-card">
          {customers.map((c) => (
            <li key={c.id} className="flex items-center gap-3 p-3">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 font-semibold">
                  {c.name || "No name yet"}
                  {c.isBlocked && <Badge variant="destructive">Blocked</Badge>}
                </p>
                <p className="tabular text-sm text-muted-foreground">
                  <a href={`tel:${c.phone}`} className="underline-offset-2 hover:underline">
                    {formatPhone(c.phone)}
                  </a>
                  {" · "}
                  {c.orderCount} {c.orderCount === 1 ? "order" : "orders"} · since{" "}
                  {formatDate(c.createdAt)}
                </p>
              </div>
              <BlockButton customer={c} />
            </li>
          ))}
        </ul>
      )}
      {query.hasNextPage && (
        <Button
          variant="outline"
          className="justify-self-center"
          disabled={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          {query.isFetchingNextPage ? "Loading…" : "Show more"}
        </Button>
      )}
    </AdminPage>
  );
}

function BlockButton({ customer }: { customer: Customer }) {
  const block = useBlockCustomer();
  if (customer.isBlocked) {
    return (
      <Button
        variant="outline"
        size="sm"
        disabled={block.isPending}
        onClick={() =>
          block.mutate(
            { id: customer.id, isBlocked: false },
            { onSuccess: () => toast.success("Customer unblocked") },
          )
        }
      >
        Unblock
      </Button>
    );
  }
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-destructive">
          Block
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Block {customer.name || formatPhone(customer.phone)}?</AlertDialogTitle>
          <AlertDialogDescription>
            They're logged out at once and can't log in or order until you unblock them. Open orders
            stay as they are.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-white hover:bg-destructive/90"
            onClick={() =>
              block.mutate(
                { id: customer.id, isBlocked: true },
                { onSuccess: () => toast.success("Customer blocked") },
              )
            }
          >
            Block
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
