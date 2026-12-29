import { type ComponentProps, useEffect, useState } from "react";
import { toast } from "sonner";
import type { Order } from "#shared";
import { ConfirmDialog } from "@/components/confirm-dialog.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { useCancelOrder } from "./queries.ts";

/** What cancelling means for the money. Only a payment whose UTR was sent can be refunded. */
function consequence({ method, status }: Order["payment"]): string {
  if (status === "verified") return "We'll send your UPI payment back to you. You can't undo this.";
  if (status === "submitted")
    return "Once we find your UPI payment, we'll send it back to you. You can't undo this.";
  if (method === "upi" && status === "pending")
    return "Already paid? Send us the UTR number first, so we can send your money back. You can't undo this.";
  return "You can't undo this.";
}

/** In the dialog, so it's there exactly while the dialog is open. */
function Reason({
  onAsking,
  ...props
}: ComponentProps<typeof Textarea> & { onAsking: (asking: boolean) => void }) {
  useEffect(() => {
    onAsking(true);
    return () => onAsking(false);
  }, [onAsking]);
  return (
    <Textarea
      aria-label="Reason (optional)"
      placeholder="Reason (optional)"
      maxLength={200}
      {...props}
    />
  );
}

/**
 * The customer can cancel until the order is packed. If that happens while they're asked, the
 * dialog stays and the API's answer says why: closed by itself, it would look cancelled. Once the
 * order is cancelled there's nothing left to ask, also when the answer to their own tap got lost.
 */
export function CancelOrder({ order }: { order: Order }) {
  const cancel = useCancelOrder(order.id);
  const [reason, setReason] = useState("");
  const [asking, setAsking] = useState(false);
  if (order.status === "cancelled" || (!order.canCancel && !asking)) return null;
  return (
    <div className="grid gap-2">
      <ConfirmDialog
        trigger={
          <Button
            variant="outline"
            className="w-full border-destructive/40 text-destructive hover:bg-destructive/5 hover:text-destructive"
          >
            Cancel order
          </Button>
        }
        title={`Cancel order ${order.orderNo}?`}
        description={consequence(order.payment)}
        keep="Keep order"
        confirm="Cancel order"
        onConfirm={async () => {
          await cancel.mutateAsync(reason.trim() || undefined);
          toast.success("Your order was cancelled");
        }}
      >
        <Reason value={reason} onChange={(e) => setReason(e.target.value)} onAsking={setAsking} />
      </ConfirmDialog>
      <p className="text-center text-sm text-muted-foreground">
        You can cancel until your order is packed.
      </p>
    </div>
  );
}
