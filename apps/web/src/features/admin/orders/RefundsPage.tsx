import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import type { AdminOrder } from "#shared";
import { formatPaise } from "#shared";
import { Field } from "@/components/field.tsx";
import { EmptyState, LoadError, PageSpinner } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx";
import { Input } from "@/components/ui/input.tsx";
import { formatPhone } from "@/lib/format.ts";
import { AdminPage } from "../ui.tsx";
import { useMarkRefunded, useRefunds } from "./queries.ts";

/** Cancelled orders whose UPI payment the admin has to send back by hand. */
export function RefundsPage() {
  const query = useRefunds();
  const items = query.data?.items ?? [];
  return (
    <AdminPage
      title="Refunds"
      subtitle="Cancelled orders that were paid by UPI. Send the money back, then mark it done."
    >
      {query.isPending ? (
        <PageSpinner />
      ) : query.isError ? (
        <LoadError error={query.error} onRetry={() => void query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState icon={CheckCircle2} art="all-done" title="No refunds to send" />
      ) : (
        <ul className="grid gap-3">
          {items.map((order) => (
            <li key={order.id}>
              <RefundCard order={order} />
            </li>
          ))}
        </ul>
      )}
    </AdminPage>
  );
}

function RefundCard({ order }: { order: AdminOrder }) {
  const [open, setOpen] = useState(false);
  return (
    <article className="grid gap-2 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link to={`/admin/orders/${order.id}`} className="font-semibold hover:underline">
          {order.orderNo}
        </Link>
        <span className="tabular text-lg font-bold">{formatPaise(order.amounts.total)}</span>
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
      <Button className="justify-self-start" onClick={() => setOpen(true)}>
        Mark refund sent
      </Button>
      <RefundDialog order={order} open={open} onOpenChange={setOpen} />
    </article>
  );
}

export function RefundDialog({
  order,
  open,
  onOpenChange,
}: {
  order: AdminOrder;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const markRefunded = useMarkRefunded();
  const [note, setNote] = useState("");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Refund {formatPaise(order.amounts.total)} sent?</DialogTitle>
          <DialogDescription>
            The customer sees this note, such as the refund's UTR.
          </DialogDescription>
        </DialogHeader>
        <Field label="Note" optional>
          <Input
            maxLength={200}
            placeholder="Refund UTR 123456789012"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>
        <Button
          size="lg"
          disabled={markRefunded.isPending}
          onClick={() =>
            markRefunded.mutate(
              { id: order.id, note: note.trim() || undefined },
              {
                onSuccess: () => {
                  onOpenChange(false);
                  toast.success("Refund marked as sent");
                },
              },
            )
          }
        >
          Yes, refund sent
        </Button>
      </DialogContent>
    </Dialog>
  );
}
