import { Banknote, Smartphone } from "lucide-react";
import type { PaymentMethod, Settings } from "#shared";
import { formatPaise } from "#shared";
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
  onChange,
}: {
  settings: Settings;
  value: PaymentMethod | undefined;
  onChange: (method: PaymentMethod) => void;
}) {
  return (
    <div className="grid gap-2" role="radiogroup" aria-label="Payment">
      {methodOffered("upi", settings) && (
        <Choice
          name="payment"
          checked={value === "upi"}
          onSelect={() => onChange("upi")}
          icon={<Smartphone className="size-5" aria-hidden />}
          title="Pay now by UPI"
          detail="Scan the QR code with any UPI app, then enter the UTR number"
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

export const methodOffered = (method: PaymentMethod, settings: Settings) =>
  method === "upi" ? settings.upiEnabled && Boolean(settings.upiVpa) : settings.codEnabled;
