import { Banknote, Smartphone, TriangleAlert } from "lucide-react";
import type { PaymentMethod, Settings } from "#shared";
import { formatPaise } from "#shared";
import { Notice } from "@/components/states.tsx";
import { methodOffered } from "../../payment-methods.ts";
import { Choice } from "./Step.tsx";

export const placeLabel = (method: PaymentMethod | undefined, total: number | undefined) =>
  total === undefined
    ? "Place order"
    : method === "upi"
      ? `Place order · pay ${formatPaise(total)} by UPI`
      : `Place order · ${formatPaise(total)}`;

export function PaymentPicker({
  settings,
  value,
  gone,
  onChange,
}: {
  settings: Settings;
  value: PaymentMethod | undefined;
  /** The one the customer picked, if it was switched off since: they have to choose again. */
  gone: PaymentMethod | undefined;
  onChange: (method: PaymentMethod) => void;
}) {
  return (
    <div className="grid gap-2" role="radiogroup" aria-label="Payment">
      {gone && (
        <Notice tone="warning" icon={TriangleAlert}>
          {gone === "cod" ? "Pay on delivery" : "UPI payment"} isn't available any more. Please
          choose how to pay.
        </Notice>
      )}
      {methodOffered("upi", settings) && (
        <Choice
          name="payment"
          checked={value === "upi"}
          onSelect={() => onChange("upi")}
          icon={<Smartphone className="size-5" aria-hidden />}
          title="Pay now by UPI"
          detail="Place the order, then pay with any UPI app and send us the 12-digit UTR number it shows"
        />
      )}
      {settings.codEnabled && (
        <Choice
          name="payment"
          checked={value === "cod"}
          onSelect={() => onChange("cod")}
          icon={<Banknote className="size-5" aria-hidden />}
          title="Pay on delivery"
          detail="Cash, or scan our UPI QR at your door"
        />
      )}
    </div>
  );
}
