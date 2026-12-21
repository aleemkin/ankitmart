import { useState } from "react";
import { toast } from "sonner";
import { type AdminOrder, type CollectedVia, formatPaise } from "#shared";
import { Button } from "@/components/ui/button.tsx";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx";
import { CollectButtons } from "./CollectButtons.tsx";
import { useDeliverOrder, useSetOrderStatus } from "./queries.ts";

const NEXT = {
  placed: { label: "Confirm order", status: "confirmed" },
  confirmed: { label: "Mark packed", status: "packed" },
  packed: { label: "Out for delivery", status: "out_for_delivery" },
} as const;

/** The one button that moves the order to its next step. */
export function NextStepButton({ order, className }: { order: AdminOrder; className?: string }) {
  const setStatus = useSetOrderStatus();
  const [delivering, setDelivering] = useState(false);
  const { status } = order;

  if (status === "delivered" || status === "cancelled") return null;
  if (status === "out_for_delivery") {
    return (
      <>
        <Button className={className} onClick={() => setDelivering(true)}>
          Mark delivered
        </Button>
        {delivering && <DeliverDialog order={order} onClose={() => setDelivering(false)} />}
      </>
    );
  }
  const next = NEXT[status];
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

/**
 * Marking delivered asks how the money was collected, unless the customer sent a UTR. A UTR that
 * isn't checked yet stays to be checked, or the money can be collected now instead.
 */
function DeliverDialog({ order, onClose }: { order: AdminOrder; onClose: () => void }) {
  const deliver = useDeliverOrder();
  const total = formatPaise(order.amounts.total);
  const { status, utr } = order.payment;
  const verified = status === "verified";
  const unchecked = status === "submitted";
  const done = (collectedVia?: CollectedVia) =>
    deliver.mutate(
      { id: order.id, collectedVia },
      {
        onSuccess: () => {
          onClose();
          toast.success(`${order.orderNo} delivered`);
        },
      },
    );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Deliver {order.orderNo}</DialogTitle>
          <DialogDescription>
            {verified
              ? "Paid by UPI. Confirm the order was handed over."
              : unchecked
                ? `You haven't checked the UPI payment of ${total} yet (UTR ${utr}). You can still check it after delivering.`
                : `How was ${total} collected?`}
          </DialogDescription>
        </DialogHeader>
        {(verified || unchecked) && (
          <Button size="lg" disabled={deliver.isPending} onClick={() => done()}>
            Mark delivered
          </Button>
        )}
        {unchecked && (
          <p className="text-sm text-muted-foreground">
            Or, if you collected the money at the door instead:
          </p>
        )}
        {!verified && <CollectButtons disabled={deliver.isPending} onChoose={done} />}
      </DialogContent>
    </Dialog>
  );
}
