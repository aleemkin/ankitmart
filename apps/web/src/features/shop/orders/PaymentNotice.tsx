import { CheckCircle2, Clock, Info, RotateCcw, XCircle } from "lucide-react";
import { formatPaise, type Order } from "#shared";
import { Notice } from "@/components/states.tsx";
import { formatDateTime } from "@/lib/format.ts";
import { CallShop } from "../CallShop.tsx";

const NOT_FOUND_ADVICE: Partial<Record<Order["status"], string>> = {
  delivered: "Please call the shop.",
  cancelled: "There's nothing to refund. If you did pay, please call the shop.",
};

/** Where a UPI payment or its refund stands, and what the customer can do about it. */
export function PaymentNotice({ order }: { order: Order }) {
  const { status, method, utr, refund } = order.payment;
  const total = formatPaise(order.amounts.total);
  if (refund?.status === "pending") {
    return status === "verified" ? (
      <Notice icon={RotateCcw}>
        <strong className="block">We'll send your refund</strong>
        The shop will send {total} back to you by UPI. You'll see it here once it's sent.
      </Notice>
    ) : (
      <Notice icon={Clock}>
        <strong className="block">We're checking your payment</strong>
        Once we find it, we'll send {total} back to you by UPI.
      </Notice>
    );
  }
  if (refund) {
    return (
      <Notice tone="success" icon={CheckCircle2}>
        <strong className="block">Your refund of {total} was sent</strong>
        {refund.doneAt && formatDateTime(refund.doneAt)}
        {refund.note && ` · ${refund.note}`}
      </Notice>
    );
  }
  if (method !== "upi") return null;
  if (status === "pending" && order.status === "cancelled") {
    return (
      <Notice icon={Info}>
        If you already paid for this order, please call the shop.
        <CallShop className="mt-3 flex w-fit" />
      </Notice>
    );
  }
  if (status === "submitted") {
    return (
      <Notice icon={Clock}>
        <strong className="block">We're checking your payment</strong>
        We got your UTR number <span className="tabular font-semibold">{utr}</span>. There's nothing
        more to do{order.status === "delivered" ? "." : ": your order goes ahead in the meantime."}
      </Notice>
    );
  }
  if (status === "verified") {
    return (
      <Notice tone="success" icon={CheckCircle2}>
        <strong className="block">Payment received</strong>
        Thank you!
      </Notice>
    );
  }
  if (status === "rejected") {
    return (
      <Notice tone="error" icon={XCircle}>
        <strong className="block">We couldn't find your payment</strong>
        No payment with the UTR number <span className="tabular font-semibold">{utr}</span> reached
        us.{" "}
        {NOT_FOUND_ADVICE[order.status] ??
          "Please call the shop, or pay when your order is delivered."}
        <CallShop className="mt-3 flex w-fit text-foreground" />
      </Notice>
    );
  }
  return null;
}
