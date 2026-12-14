import { Banknote, ChevronRight, Navigation, Phone, Smartphone, Zap } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import type { AdminOrder, CollectedVia } from "#shared";
import { formatPaise } from "#shared";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog.tsx";
import { Button } from "@/components/ui/button.tsx";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { formatDay, formatPhone, plural } from "@/lib/format.ts";
import { COLLECTED_VIA_LABEL } from "@/lib/labels.ts";
import { istToday } from "@/lib/time.ts";
import { cn } from "@/lib/utils.ts";
import { StatusBadge } from "../../shop/orders/StatusBadge.tsx";
import { useDeliverOrder, useSetOrderStatus } from "./queries.ts";

/** What the admin should do next with the payment, in a few words. */
function paymentSummary(order: AdminOrder): { text: string; tone: "ok" | "todo" | "bad" } {
  const { payment } = order;
  const total = formatPaise(order.amounts.total);
  if (payment.status === "collected") {
    return {
      text: `Paid on delivery${payment.collectedVia ? ` (${COLLECTED_VIA_LABEL[payment.collectedVia]})` : ""}`,
      tone: "ok",
    };
  }
  if (payment.method === "cod") return { text: `Collect ${total}`, tone: "todo" };
  switch (payment.status) {
    case "verified":
      return { text: "Paid by UPI", tone: "ok" };
    case "submitted":
      return { text: `UTR to check: ${payment.utr ?? ""}`, tone: "todo" };
    case "rejected":
      return { text: `UPI not found. Collect ${total}`, tone: "bad" };
    default:
      return { text: `UPI not paid yet (${total})`, tone: "bad" };
  }
}

/** When the order is due: "Express", "Today, 5–7 PM", or "Overdue: Fri, 18 Dec, 5–7 PM". */
export function dueText(order: AdminOrder): string {
  const slot = order.delivery.slot;
  if (order.delivery.type === "express" || !slot) return "Express";
  const today = istToday();
  const day =
    slot.date === today
      ? "Today"
      : slot.date < today
        ? `Overdue: ${formatDay(slot.date)}`
        : formatDay(slot.date);
  return `${day}, ${slot.label}`;
}

const telLink = (phone: string) => `tel:${phone}`;

/** Opens the phone's map app (Organic Maps, OsmAnd, …) at the delivery pin. */
export function geoLink(order: AdminOrder): string | null {
  const location = order.address.location;
  if (!location) return null;
  const { lat, lng } = location;
  return `geo:${lat},${lng}?q=${lat},${lng}(${encodeURIComponent(order.address.name)})`;
}

const NEXT: Partial<
  Record<
    AdminOrder["status"],
    { label: string; status: "confirmed" | "packed" | "out_for_delivery" }
  >
> = {
  placed: { label: "Confirm order", status: "confirmed" },
  confirmed: { label: "Mark packed", status: "packed" },
  packed: { label: "Out for delivery", status: "out_for_delivery" },
};

/** The one button that moves the order to its next step. */
export function NextStepButton({ order, className }: { order: AdminOrder; className?: string }) {
  const setStatus = useSetOrderStatus();
  const [delivering, setDelivering] = useState(false);
  const next = NEXT[order.status];

  if (order.status === "out_for_delivery") {
    return (
      <>
        <Button className={className} onClick={() => setDelivering(true)}>
          Mark delivered
        </Button>
        <DeliverDialog order={order} open={delivering} onOpenChange={setDelivering} />
      </>
    );
  }
  if (!next) return null;
  return (
    <Button
      className={className}
      disabled={setStatus.isPending}
      onClick={() =>
        setStatus.mutate(
          { id: order.id, status: next.status },
          { onSuccess: () => toast.success(`${order.orderNo}: ${next.label.toLowerCase()}`) },
        )
      }
    >
      {setStatus.isPending ? "Saving…" : next.label}
    </Button>
  );
}

/** Marking delivered asks how the money was collected, unless it was paid by UPI already. */
function DeliverDialog({
  order,
  open,
  onOpenChange,
}: {
  order: AdminOrder;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const deliver = useDeliverOrder();
  const paidOnline = order.payment.status === "verified" || order.payment.status === "submitted";
  const done = (collectedVia?: CollectedVia) =>
    deliver.mutate(
      { id: order.id, collectedVia },
      {
        onSuccess: () => {
          onOpenChange(false);
          toast.success(`${order.orderNo} delivered`);
        },
      },
    );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Deliver {order.orderNo}</DialogTitle>
          <DialogDescription>
            {paidOnline
              ? "Paid by UPI. Confirm the order was handed over."
              : `How was ${formatPaise(order.amounts.total)} collected?`}
          </DialogDescription>
        </DialogHeader>
        {paidOnline ? (
          <Button size="lg" disabled={deliver.isPending} onClick={() => done()}>
            Mark delivered
          </Button>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Button
              size="lg"
              variant="outline"
              disabled={deliver.isPending}
              onClick={() => done("cash")}
              className="h-16 flex-col gap-1"
            >
              <Banknote className="size-5" aria-hidden />
              Cash
            </Button>
            <Button
              size="lg"
              variant="outline"
              disabled={deliver.isPending}
              onClick={() => done("upi")}
              className="h-16 flex-col gap-1"
            >
              <Smartphone className="size-5" aria-hidden />
              UPI at the door
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Cancelling needs a reason, which the customer sees. Stock goes back at once. */
export function CancelDialog({
  order,
  open,
  onOpenChange,
}: {
  order: AdminOrder;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const setStatus = useSetOrderStatus();
  const [reason, setReason] = useState("");
  const paid = order.payment.status === "submitted" || order.payment.status === "verified";
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Cancel {order.orderNo}?</AlertDialogTitle>
          <AlertDialogDescription>
            The items go back in stock.{paid ? " The UPI payment will show under Refunds." : ""}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <Textarea
          aria-label="Reason, shown to the customer"
          placeholder="Reason, shown to the customer"
          maxLength={200}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
        <AlertDialogFooter>
          <AlertDialogCancel>Keep order</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-white hover:bg-destructive/90"
            disabled={!reason.trim() || setStatus.isPending}
            onClick={(event) => {
              event.preventDefault();
              setStatus.mutate(
                { id: order.id, status: "cancelled", reason: reason.trim() },
                {
                  onSuccess: () => {
                    onOpenChange(false);
                    toast.success(`${order.orderNo} cancelled`);
                  },
                },
              );
            }}
          >
            Cancel order
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** An order in a list: who, where, when, how it's paid, and what to do next. */
export function AdminOrderCard({
  order,
  actions = true,
}: {
  order: AdminOrder;
  actions?: boolean;
}) {
  const pay = paymentSummary(order);
  const geo = geoLink(order);
  const open = order.status !== "delivered" && order.status !== "cancelled";
  return (
    <article className="rounded-xl border bg-card">
      <Link
        to={`/admin/orders/${order.id}`}
        className="flex items-start gap-3 p-4 pb-3 hover:bg-accent/40 focus-visible:bg-accent focus-visible:outline-none"
      >
        <div className="grid min-w-0 flex-1 gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">{order.orderNo}</span>
            <StatusBadge status={order.status} />
          </div>
          <p
            className={cn(
              "flex items-center gap-1 text-sm font-semibold",
              order.delivery.type === "express"
                ? "text-offer"
                : dueText(order).startsWith("Overdue")
                  ? "text-destructive"
                  : "text-foreground",
            )}
          >
            {order.delivery.type === "express" && <Zap className="size-4" aria-hidden />}
            {dueText(order)}
          </p>
          <p className="text-sm">
            <span className="font-semibold">{order.customer.name || order.address.name}</span>
            <span className="text-muted-foreground">
              {" · "}
              {order.address.line1}
              {order.address.landmark ? `, ${order.address.landmark}` : ""}
            </span>
          </p>
          <p className="tabular text-sm">
            <span className="font-semibold">{formatPaise(order.amounts.total)}</span>
            {" · "}
            <span
              className={cn(
                pay.tone === "ok" && "text-primary",
                pay.tone === "todo" && "font-semibold text-warning-foreground",
                pay.tone === "bad" && "font-semibold text-destructive",
              )}
            >
              {pay.text}
            </span>
            {" · "}
            <span className="text-muted-foreground">{plural(order.items.length, "item")}</span>
          </p>
        </div>
        <ChevronRight className="mt-1 size-5 shrink-0 text-muted-foreground" aria-hidden />
      </Link>
      {actions && open && (
        <div className="flex flex-wrap gap-2 border-t p-3">
          {order.address.phone && (
            <Button variant="outline" size="sm" asChild>
              <a
                href={telLink(order.address.phone)}
                aria-label={`Call ${formatPhone(order.address.phone)}`}
              >
                <Phone className="size-4" aria-hidden />
                Call
              </a>
            </Button>
          )}
          {geo && (
            <Button variant="outline" size="sm" asChild>
              <a href={geo}>
                <Navigation className="size-4" aria-hidden />
                Navigate
              </a>
            </Button>
          )}
          <NextStepButton order={order} className="ml-auto h-9" />
        </div>
      )}
    </article>
  );
}
