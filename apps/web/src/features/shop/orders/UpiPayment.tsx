import { QrCode, Smartphone } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { formatPaise, type Order } from "#shared";
import { Panel } from "@/components/page.tsx";
import { Button } from "@/components/ui/button.tsx";
import { cn } from "@/lib/utils.ts";
import { Step } from "../checkout/steps/Step.tsx";
import { UtrForm } from "./UtrForm.tsx";

/**
 * Paying a UPI order: pay the shop, then send the 12-digit UTR number from the UPI app. The shop
 * checks it against its bank account. A phone can't scan its own screen, so phones get a button
 * that opens the UPI app, with the QR code one tap away for paying from another phone.
 * On a cancelled order, or once the shop has no UPI ID any more, only the UTR can be sent, for
 * someone who had paid already.
 */
export function UpiPayment({
  order,
  utr,
  onUtr,
}: {
  order: Order;
  utr: string;
  onUtr: (utr: string) => void;
}) {
  const [showQr, setShowQr] = useState(false);
  const total = formatPaise(order.amounts.total);
  const form = <UtrForm orderId={order.id} utr={utr} onChange={onUtr} />;

  const link = order.upiLink;

  if (order.status === "cancelled" || !link) {
    return (
      <Panel title="Already paid?">
        <p className="mb-4 text-sm">
          Send us the UTR number, and{" "}
          {order.status === "cancelled"
            ? "we'll send your money back once we find it."
            : "we'll check your payment."}
        </p>
        {form}
      </Panel>
    );
  }
  // The same ID as in the QR code, never another one from the shop's settings.
  const upiId = new URLSearchParams(link.split("?")[1]).get("pa");

  return (
    <section
      aria-labelledby="pay"
      className="overflow-hidden rounded-xl border-2 border-primary bg-card"
    >
      <div className="bg-secondary px-4 py-4 text-secondary-foreground sm:px-6">
        <h2 id="pay" className="font-sans tracking-normal">
          <span className="block text-sm font-semibold">Pay by UPI</span>
          <span className="tabular block text-4xl leading-tight font-extrabold">{total}</span>
        </h2>
        <p className="mt-1 text-sm">
          {order.status === "out_for_delivery"
            ? "Pay now and send us the UTR number, or pay when your order arrives. Please don't pay twice."
            : "Please pay this exact amount and send us the UTR number soon, or the shop may cancel the order. Without the number, we can't find your payment."}
        </p>
      </div>

      <div className="grid gap-8 p-4 sm:p-6 md:grid-cols-2 md:items-start">
        <Step number={1} title="Pay the shop">
          {/* Kept on wide touch screens too: a tablet, or a phone held sideways. */}
          <Button asChild size="lg" className="sm:pointer-fine:hidden">
            <a href={link}>
              <Smartphone className="size-5" aria-hidden />
              Open UPI app
            </a>
          </Button>
          <Button
            variant="outline"
            className="sm:hidden"
            aria-expanded={showQr}
            aria-controls="upi-qr"
            onClick={() => setShowQr(!showQr)}
          >
            <QrCode className="size-5" aria-hidden />
            {showQr ? "Hide QR code" : "Pay from another phone"}
          </Button>
          <div
            id="upi-qr"
            className={cn("grid justify-items-center gap-2", !showQr && "max-sm:hidden")}
          >
            <div className="rounded-xl border bg-white p-3">
              <QRCodeSVG
                value={link}
                size={196}
                level="M"
                title={`UPI QR code to pay ${total}`}
                className="block"
              />
            </div>
            <p className="text-center text-sm text-muted-foreground">
              Scan with any UPI app, such as Google Pay, PhonePe or Paytm.
            </p>
          </div>
          {upiId && (
            <p className="text-sm text-muted-foreground">
              Or pay {total} to this UPI ID in your app:
              <span className="block font-semibold break-all text-foreground select-all">
                {upiId}
              </span>
            </p>
          )}
        </Step>

        <Step number={2} title="Send us the UTR number">
          {form}
        </Step>
      </div>
    </section>
  );
}
