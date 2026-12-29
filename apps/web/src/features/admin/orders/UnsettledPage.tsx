import { CheckCircle2 } from "lucide-react";
import type { AdminOrder } from "#shared";
import { EmptyState, QueryState, StaleNotice } from "@/components/states.tsx";
import { AdminPage } from "../ui.tsx";
import { AdminOrderCard } from "./AdminOrderCard.tsx";
import { useUnsettledPayments } from "./queries.ts";

/** Delivered orders whose UPI money isn't certain: the goods are gone, so nothing else shows them. */
export function UnsettledPage() {
  const query = useUnsettledPayments();
  const orders = query.data?.items ?? [];
  return (
    <AdminPage
      title="UPI payments"
      subtitle="Delivered orders whose UPI payment isn't settled yet."
    >
      <StaleNotice query={query} />
      <QueryState query={query}>
        {orders.length === 0 ? (
          <EmptyState icon={CheckCircle2} art="all-done" title="No UPI payments to settle" />
        ) : (
          <>
            <Section
              title="To check"
              hint="Open the order and check its UTR against your bank or UPI app."
              orders={orders.filter((order) => order.payment.status === "submitted")}
            />
            <Section
              title="Not paid yet"
              hint="The payment wasn't found. Once the customer has paid you, open the order and tap how they paid."
              orders={orders.filter((order) => order.payment.status === "rejected")}
            />
          </>
        )}
      </QueryState>
    </AdminPage>
  );
}

function Section({ title, hint, orders }: { title: string; hint: string; orders: AdminOrder[] }) {
  if (orders.length === 0) return null;
  return (
    <section className="grid gap-3">
      <div>
        <h2 className="font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">{hint}</p>
      </div>
      <ul className="grid gap-3">
        {orders.map((order) => (
          <li key={order.id}>
            <AdminOrderCard order={order} from="UPI payments" />
          </li>
        ))}
      </ul>
    </section>
  );
}
