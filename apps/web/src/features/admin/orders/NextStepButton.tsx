import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { type AdminOrder, type CollectedVia, formatPaise, type OrderStatus } from "#shared";
import { Button } from "@/components/ui/button.tsx";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx";
import { ORDER_STATUS_LABEL } from "@/lib/labels.ts";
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
  const [leaving, setLeaving] = useState<OrderStatus>();
  const { status } = order;

  // The next step's button takes the same place, and orders never go back: a quick second tap
  // must not land on it, also when the step came from another device. In a list, the saved order still shows its old step until the list has
  // loaded again, so the second starts only when the new step is on screen.
  const shown = useRef(status);
  useEffect(() => {
    if (shown.current !== status) setLeaving(shown.current);
    shown.current = status;
  }, [status]);
  useEffect(() => {
    if (!leaving || status === leaving) return;
    const timer = setTimeout(() => setLeaving(undefined), 1000);
    return () => clearTimeout(timer);
  }, [leaving, status]);

  if (status === "delivered" || status === "cancelled") return null;
  if (status === "out_for_delivery") {
    return (
      <>
        <Button
          className={className}
          disabled={Boolean(leaving)}
          onClick={() => setDelivering(true)}
        >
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
      disabled={setStatus.isPending || Boolean(leaving)}
      onClick={() =>
        setStatus.mutate(
          { id: order.id, status: next.status },
          {
            onSuccess: () => {
              setLeaving(status);
              toast.success(`${order.orderNo}: ${ORDER_STATUS_LABEL[next.status].toLowerCase()}`);
            },
          },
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
        onSuccess: ({ payment }) => {
          onClose();
          if (payment.status === "submitted") {
            toast.success(`${order.orderNo} delivered. Its UPI payment still has to be checked.`);
          } else if (payment.status === "collected" && payment.utr && !utr) {
            // The customer sent it while this dialog was open.
            toast.warning(
              `${order.orderNo} delivered. The customer had also sent UTR ${payment.utr}. Check your bank app, and send the money back if they paid twice.`,
              { duration: 15_000 },
            );
          } else {
            toast.success(`${order.orderNo} delivered`);
          }
        },
      },
    );

  return (
    <Dialog open onOpenChange={(open) => !open && !deliver.isPending && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Deliver {order.orderNo}</DialogTitle>
          <DialogDescription>
            {verified
              ? "Paid by UPI. Confirm the order was handed over. You can't undo this."
              : unchecked
                ? `You haven't checked the UPI payment of ${total} yet (UTR ${utr}). You can still check it after delivering: it stays on Today until you do. You can't undo this.`
                : `How was ${total} collected? Tapping one marks the order delivered. You can't undo this.`}
          </DialogDescription>
        </DialogHeader>
        {(verified || unchecked) && (
          <Button size="lg" disabled={deliver.isPending} onClick={() => done()}>
            Mark delivered
          </Button>
        )}
        {unchecked && (
          <p className="text-sm text-muted-foreground">
            Or, if the UPI payment didn't reach you and you collected the money at the door (you
            can't check the UPI payment after this):
          </p>
        )}
        {!verified && <CollectButtons disabled={deliver.isPending} onChoose={done} />}
      </DialogContent>
    </Dialog>
  );
}
