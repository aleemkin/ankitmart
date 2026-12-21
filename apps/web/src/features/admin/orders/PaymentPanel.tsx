import { toast } from "sonner";
import { type AdminOrder, formatPaise } from "#shared";
import { BillRow } from "@/components/bill.tsx";
import { ConfirmDialog } from "@/components/confirm-dialog.tsx";
import { Panel } from "@/components/page.tsx";
import { Button } from "@/components/ui/button.tsx";
import { PAYMENT_METHOD_LABEL, paymentStatusText } from "@/lib/labels.ts";
import { CollectButtons } from "./CollectButtons.tsx";
import { useCollectPayment, useRejectPayment, useVerifyPayment } from "./queries.ts";

/** How the order is paid, and checking a UPI payment against the bank account. */
export function PaymentPanel({ order }: { order: AdminOrder }) {
  const { payment } = order;
  const collect = useCollectPayment();
  const delivered = order.status === "delivered";

  return (
    <Panel title="Payment">
      <dl className="grid gap-1.5 text-sm">
        <BillRow label="Method">{PAYMENT_METHOD_LABEL[payment.method]}</BillRow>
        <BillRow label="Status">{paymentStatusText(payment)}</BillRow>
        {payment.utr && <BillRow label="UTR">{payment.utr}</BillRow>}
      </dl>
      {/* Money that was sent back has nothing left to check. */}
      {payment.status === "submitted" && payment.refund?.status !== "done" && (
        <CheckPayment order={order} />
      )}
      {payment.status === "rejected" && delivered && (
        <div className="mt-4 grid max-w-sm gap-2">
          <p className="text-sm">
            The payment wasn't found. Once the customer has paid you{" "}
            <span className="tabular font-semibold">{formatPaise(order.amounts.total)}</span>,
            choose how:
          </p>
          <CollectButtons
            disabled={collect.isPending}
            onChoose={(collectedVia) =>
              collect.mutate(
                { id: order.id, collectedVia },
                { onSuccess: () => toast.success("Payment recorded") },
              )
            }
          />
        </div>
      )}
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
          description={`The customer is told we couldn't find it. They can't send another UTR: ${
            order.status === "cancelled"
              ? "no refund will be due."
              : order.status === "delivered"
                ? "collect the money and record it here."
                : "collect the money on delivery, or cancel the order."
          }`}
          keep="Go back"
          confirm="Mark not received"
          onConfirm={() => reject.mutateAsync(order.id)}
        />
      </div>
    </div>
  );
}
