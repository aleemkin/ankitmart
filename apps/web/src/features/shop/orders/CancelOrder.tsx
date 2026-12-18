import { useState } from "react";
import { toast } from "sonner";
import { type Order, UPI_SENT } from "#shared";
import { ConfirmDialog } from "@/components/confirm-dialog.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { useCancelOrder } from "./queries.ts";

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
      description={
        UPI_SENT.includes(order.payment.status)
          ? "We'll send your UPI payment back to you."
          : "You can't undo this."
      }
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
