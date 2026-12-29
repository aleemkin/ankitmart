import { toast } from "sonner";
import { type AdminOrder, formatPaise, OPEN_STATUSES } from "#shared";
import { BillRow } from "@/components/bill.tsx";
import { ConfirmDialog } from "@/components/confirm-dialog.tsx";
import { Panel } from "@/components/page.tsx";
import { Button } from "@/components/ui/button.tsx";
import { PAYMENT_METHOD_LABEL, paymentStatusText } from "@/lib/labels.ts";
import { CollectButtons } from "./CollectButtons.tsx";
import { customerSees } from "./order-text.ts";
import { useCollectPayment, useRejectPayment, useVerifyPayment } from "./queries.ts";

/** How the order is paid, and checking a UPI payment against the bank account. */
export function PaymentPanel({ order }: { order: AdminOrder }) {
  const { payment } = order;
  const total = <span className="tabular">{formatPaise(order.amounts.total)}</span>;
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
            {order.customer.id ? (
              <>
                The payment wasn't found. Once the customer has paid you {total}, tap how they paid.
              </>
            ) : (
              <>
                The payment of {total} wasn't found, and the customer has deleted their account, so
                you can't reach them any more. If they still pay you, tap how they paid.
              </>
            )}{" "}
            It's recorded at once and can't be changed.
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
      {payment.status === "rejected" && (
        <div className="mt-4">
          <MoneyReceived order={order} />
        </div>
      )}
    </Panel>
  );
}

/** What to do about the money of an open order that isn't paid yet. */
function collectHint({ status, payment, amounts, customer }: AdminOrder): string | undefined {
  if (!OPEN_STATUSES.includes(status)) return;
  const total = formatPaise(amounts.total);
  if (payment.status === "pending" && payment.method === "upi") {
    if (customer.isBlocked) {
      return `This customer is blocked, so they can't send a UTR. Call them to ask if they have paid. If not, collect ${total} when you deliver, or cancel the order.`;
    }
    return `The customer hasn't sent a UTR yet. If they don't, collect ${total} when you deliver, or cancel the order.`;
  }
  if (payment.status === "pending" || payment.status === "rejected") {
    return `Collect ${total} when you deliver.`;
  }
}

function CheckPayment({ order }: { order: AdminOrder }) {
  const reject = useRejectPayment();
  return (
    <div className="mt-4 grid gap-2">
      <p className="text-sm">
        Check your bank or UPI app for{" "}
        <span className="tabular">{formatPaise(order.amounts.total)}</span> with UTR{" "}
        <span className="tabular">{order.payment.utr}</span>.
      </p>
      <div className="flex flex-wrap gap-2">
        <MoneyReceived order={order} />
        <ConfirmDialog
          trigger={<Button variant="outline">Not received</Button>}
          title="Payment not found?"
          description={`${customerSees(order, "we couldn't find it")} They can't send another UTR: ${
            order.status === "cancelled"
              ? "no refund will be due."
              : order.status === "delivered"
                ? "collect the money and record it here."
                : "collect the money on delivery, or cancel the order."
          } If the money turns up later, you can still mark it as received.`}
          keep="Go back"
          confirm="Mark not received"
          onConfirm={async () => {
            await reject.mutateAsync({ id: order.id });
            toast.success("Payment marked as not received");
          }}
        />
      </div>
    </div>
  );
}

/** The payment is there: when it's checked, or later, after it was marked as not found. */
function MoneyReceived({ order }: { order: AdminOrder }) {
  const verify = useVerifyPayment();
  const late = order.payment.status === "rejected";
  return (
    <ConfirmDialog
      trigger={
        late ? (
          <Button variant="outline">I found the payment</Button>
        ) : (
          <Button>Money received</Button>
        )
      }
      title={`Did ${formatPaise(order.amounts.total)} reach you${late ? " after all" : ""}?`}
      description={[
        "Check your bank or UPI app first.",
        customerSees(order, "the payment was received"),
        late &&
          order.status === "cancelled" &&
          "The order then appears under Refunds, so you can send the money back.",
        "You can't undo this.",
      ]
        .filter(Boolean)
        .join(" ")}
      keep="Go back"
      confirm="Yes, money received"
      variant="default"
      onConfirm={async () => {
        await verify.mutateAsync({ id: order.id });
        toast.success("Payment marked as received");
      }}
    />
  );
}
