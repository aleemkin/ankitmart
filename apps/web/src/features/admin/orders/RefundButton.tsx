import { useState } from "react";
import { toast } from "sonner";
import { type AdminOrder, formatPaise } from "#shared";
import { Field } from "@/components/field.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { FormDialog } from "../ui.tsx";
import { NOTE_HINT } from "./order-text.ts";
import { useMarkRefunded } from "./queries.ts";

/** "Mark refund sent": after the admin has sent the money back from their own UPI app. */
export function RefundButton({ order }: { order: AdminOrder }) {
  const markRefunded = useMarkRefunded();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  return (
    <>
      <Button className="justify-self-start" onClick={() => setOpen(true)}>
        Mark refund sent
      </Button>
      {open && (
        <FormDialog
          title={`Refund ${formatPaise(order.amounts.total)} sent?`}
          description={`${
            order.payment.status === "submitted"
              ? "You haven't checked that this payment reached you. "
              : ""
          }${
            order.customer.id ? "The customer sees this note, such as the refund's UTR. " : ""
          }You can't undo this.`}
          className="max-w-sm"
          save="Yes, refund sent"
          saving={markRefunded.isPending}
          dirty={note.trim() !== ""}
          onClose={() => setOpen(false)}
          onSubmit={() =>
            markRefunded.mutate(
              { id: order.id, note: note.trim() || undefined },
              {
                onSuccess: () => {
                  setOpen(false);
                  toast.success("Refund marked as sent");
                },
              },
            )
          }
        >
          <Field label="Note" optional hint={NOTE_HINT}>
            <Input
              maxLength={200}
              placeholder="Refund UTR 123456789012"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </Field>
        </FormDialog>
      )}
    </>
  );
}
