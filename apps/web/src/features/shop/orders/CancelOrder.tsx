import { useState } from "react";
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

/** The customer can cancel until the order is packed. */
export function CancelOrder({ order }: { order: Order }) {
  const cancel = useCancelOrder(order.id);
  const [reason, setReason] = useState("");
  return (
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
      <Textarea
        aria-label="Reason (optional)"
        placeholder="Reason (optional)"
        maxLength={200}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
      />
    </ConfirmDialog>
  );
}
