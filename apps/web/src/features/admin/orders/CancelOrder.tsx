import { useState } from "react";
import { toast } from "sonner";
import { type AdminOrder, formatPaise, UPI_SENT } from "#shared";
import { ConfirmDialog } from "@/components/confirm-dialog.tsx";
import { Field } from "@/components/field.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { customerSees, NOTE_HINT } from "./order-text.ts";
import { useSetOrderStatus } from "./queries.ts";

/** Cancelling needs a reason, which the customer sees. Stock goes back at once. */
export function CancelOrder({ order }: { order: AdminOrder }) {
  const { method, status: paid } = order.payment;
  const setStatus = useSetOrderStatus();
  const [reason, setReason] = useState("");
  return (
    <ConfirmDialog
      trigger={<Button variant="outline">Cancel order</Button>}
      title={`Cancel ${order.orderNo}?`}
      description={[
        UPI_SENT.includes(paid) && "The UPI payment will show under Refunds.",
        method === "upi" &&
          paid === "pending" &&
          `The customer hasn't sent a UTR. If they may have paid already, call them first: ${
            order.customer.isBlocked
              ? "no refund will be listed."
              : "a refund is only listed once they send it."
          }`,
        `${customerSees(order, "it was cancelled")} Call them if they're waiting.`,
        "The items go back in stock, so customers can order them again. If something has run out, set its stock to 0 under Products afterwards.",
        "You can't undo this.",
      ]
        .filter(Boolean)
        .join("\n")}
      keep="Keep order"
      confirm="Cancel order"
      disabled={!reason.trim()}
      onConfirm={async () => {
        const { payment, orderNo, amounts } = await setStatus.mutateAsync({
          id: order.id,
          status: "cancelled",
          reason: reason.trim(),
        });
        // From the answer: the customer may have sent a UTR while this dialog was open.
        toast.success(
          payment.refund?.status === "pending"
            ? `${orderNo} cancelled. Its UPI payment of ${formatPaise(amounts.total)} is under Refunds.`
            : `${orderNo} cancelled`,
        );
      }}
    >
      <Field label="Reason, shown to the customer" hint={NOTE_HINT}>
        <Textarea maxLength={200} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Field>
    </ConfirmDialog>
  );
}
