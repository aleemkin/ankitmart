import { Copy, Smartphone } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { formatPaise, type Order, Utr } from "#shared";
import { Field } from "@/components/field.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { problemOf } from "@/lib/api.ts";
import { useSubmitPayment } from "./queries.ts";

/**
 * Paying a UPI order: scan the QR (or open a UPI app on a phone), pay, then send the 12-digit
 * UTR number from the UPI app. The shop checks it against its bank account.
 */
export function UpiPayment({ order }: { order: Order }) {
  const submit = useSubmitPayment(order.id);
  const [utr, setUtr] = useState("");
  const [error, setError] = useState<string>();
  const link = order.upiLink;
  if (!link) return null;
  const vpa = new URLSearchParams(link.split("?")[1]).get("pa") ?? "";

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = Utr.safeParse(utr.trim());
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message);
      return;
    }
    submit.mutate(parsed.data, {
      onSuccess: () => toast.success("Thanks! We'll check your payment shortly."),
      onError: (e) => setError(problemOf(e).message),
    });
  };

  return (
    <section
      aria-labelledby="pay"
      className="grid gap-4 rounded-xl border-2 border-primary bg-card p-4"
    >
      <div>
        <h2 id="pay" className="text-lg font-semibold">
          Pay {formatPaise(order.amounts.total)} by UPI
        </h2>
        <p className="text-sm text-muted-foreground">
          Your order is reserved. Pay now, then send us the UTR number.
        </p>
      </div>

      <ol className="grid gap-4">
        <li className="grid gap-3">
          <p className="font-semibold">1. Pay with any UPI app</p>
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
            <div className="rounded-xl border bg-white p-3">
              <QRCodeSVG
                value={link}
                size={176}
                level="M"
                title={`UPI QR code to pay ${formatPaise(order.amounts.total)}`}
              />
            </div>
            <div className="grid w-full gap-2 text-sm">
              <Button asChild size="lg" className="sm:hidden">
                <a href={link}>
                  <Smartphone className="size-5" aria-hidden />
                  Open UPI app
                </a>
              </Button>
              <p className="text-muted-foreground">Scan the code, or pay to this UPI ID:</p>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard
                    ?.writeText(vpa)
                    .then(() => toast.success("UPI ID copied"));
                }}
                className="flex min-h-11 items-center justify-between gap-2 rounded-lg border bg-muted px-3 font-mono text-sm"
              >
                <span className="truncate">{vpa}</span>
                <Copy className="size-4 shrink-0" aria-label="Copy UPI ID" />
              </button>
              <p className="text-muted-foreground">
                Amount:{" "}
                <span className="tabular font-semibold text-foreground">
                  {formatPaise(order.amounts.total)}
                </span>
                {" · "}Note: {order.orderNo}
              </p>
            </div>
          </div>
        </li>

        <li>
          <form onSubmit={onSubmit} className="grid gap-3" noValidate>
            <p className="font-semibold">2. Send us the UTR number</p>
            <Field
              label="UTR / UPI reference number"
              hint="The 12-digit number on the payment success screen of your UPI app"
              error={error}
            >
              <Input
                inputMode="numeric"
                autoComplete="off"
                maxLength={12}
                placeholder="123456789012"
                value={utr}
                onChange={(e) => {
                  setUtr(e.target.value.replace(/\D/g, ""));
                  setError(undefined);
                }}
                className="tabular font-mono tracking-wider"
              />
            </Field>
            <p className="text-xs text-muted-foreground">
              You can send the UTR only once, so please check it before sending.
            </p>
            <Button type="submit" size="lg" disabled={submit.isPending}>
              {submit.isPending ? "Sending…" : "Send UTR"}
            </Button>
          </form>
        </li>
      </ol>
    </section>
  );
}
