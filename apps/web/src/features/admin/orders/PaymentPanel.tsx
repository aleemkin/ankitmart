import { toast } from "sonner";
import { type AdminOrder, formatPaise } from "#shared";
import { BillRow } from "@/components/bill.tsx";
import { ConfirmDialog } from "@/components/confirm-dialog.tsx";
import { Panel } from "@/components/page.tsx";
import { Button } from "@/components/ui/button.tsx";
import { PAYMENT_METHOD_LABEL, paymentStatusText } from "@/lib/labels.ts";
import { useRejectPayment, useVerifyPayment } from "./queries.ts";

/** How the order is paid, and checking a UPI payment against the bank account. */
export function PaymentPanel({ order }: { order: AdminOrder }) {
  const { payment } = order;

  return (
    <Panel title="Payment">
      <dl className="grid gap-1.5 text-sm">
        <BillRow label="Method">{PAYMENT_METHOD_LABEL[payment.method]}</BillRow>
        <BillRow label="Status">{paymentStatusText(payment)}</BillRow>
        {payment.utr && <BillRow label="UTR">{payment.utr}</BillRow>}
      </dl>
      {payment.status === "submitted" && <CheckPayment order={order} />}
    </Panel>
  );
}

function CheckPayment({ order }: { order: AdminOrder }) {
  const verify = useVerifyPayment();
  const reject = useRejectPayment();
  return (
    <div className="mt-4 grid gap-2">
      <p className="text-sm">
        Check your bank or UPI app for{" "}
        <span className="tabular font-semibold">{formatPaise(order.amounts.total)}</span> with UTR{" "}
        <span className="tabular font-semibold">{order.payment.utr}</span>.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={verify.isPending}
          onClick={() =>
            verify.mutate(order.id, {
              onSuccess: () => toast.success("Payment marked as received"),
            })
          }
        >
          Money received
        </Button>
        <ConfirmDialog
          trigger={
            <Button variant="outline" disabled={verify.isPending}>
              Not received
            </Button>
          }
          title="Payment not found?"
          description="The customer is told we couldn't find it. They can't send another UTR; collect the money on delivery, or cancel the order."
          keep="Go back"
          confirm="Mark not received"
          onConfirm={() => reject.mutateAsync(order.id)}
        />
      </div>
    </div>
  );
}
