import { toast } from "sonner";
import { type AdminOrder, formatPaise, OPEN_STATUSES } from "#shared";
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
  // Money that was sent back has nothing left to check.
  const toCheck = payment.status === "submitted" && payment.refund?.status !== "done";
  const hint = collectHint(order);

  return (
    <Panel title="Payment">
      <dl className="grid gap-1.5 text-sm">
        <BillRow label="Method">{PAYMENT_METHOD_LABEL[payment.method]}</BillRow>
        <BillRow label="Status">
          {toCheck ? "Waiting for you to check" : paymentStatusText(order)}
        </BillRow>
        {payment.utr && <BillRow label="UTR">{payment.utr}</BillRow>}
      </dl>
      {hint && <p className="mt-4 text-sm">{hint}</p>}
      {toCheck && <CheckPayment order={order} />}
      {payment.status === "rejected" && delivered && (
        <div className="mt-4 grid max-w-sm gap-2">
          <p className="text-sm">
            The payment wasn't found. Once the customer has paid you{" "}
            <span className="tabular font-semibold">{formatPaise(order.amounts.total)}</span>, tap
            how they paid. It's recorded at once and can't be changed.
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

/** What to do about the money of an open order that isn't paid yet. */
function collectHint({ status, payment, amounts }: AdminOrder): string | undefined {
  if (!OPEN_STATUSES.includes(status)) return;
  const total = formatPaise(amounts.total);
  if (payment.status === "pending" && payment.method === "upi") {
    return `The customer hasn't sent a UTR yet. If they don't, collect ${total} when you deliver, or cancel the order.`;
  }
  if (payment.status === "pending" || payment.status === "rejected") {
    return `Collect ${total} when you deliver.`;
  }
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
        <ConfirmDialog
          trigger={<Button>Money received</Button>}
          title={`Did ${formatPaise(order.amounts.total)} reach you?`}
          description="Check your bank or UPI app first. The customer is told the payment was received. You can't undo this."
          keep="Go back"
          confirm="Yes, money received"
          variant="default"
          onConfirm={async () => {
            await verify.mutateAsync(order.id);
            toast.success("Payment marked as received");
          }}
        />
        <ConfirmDialog
          trigger={<Button variant="outline">Not received</Button>}
          title="Payment not found?"
          description={`The customer is told we couldn't find it. They can't send another UTR: ${
            order.status === "cancelled"
              ? "no refund will be due."
              : order.status === "delivered"
                ? "collect the money and record it here."
                : "collect the money on delivery, or cancel the order."
          } You can't undo this.`}
          keep="Go back"
          confirm="Mark not received"
          onConfirm={async () => {
            await reject.mutateAsync(order.id);
            toast.success("Payment marked as not received");
          }}
        />
      </div>
    </div>
  );
}
