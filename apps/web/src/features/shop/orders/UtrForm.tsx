import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { Utr } from "#shared";
import { Field } from "@/components/field.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { problemOf } from "@/lib/api.ts";
import { useSubmitPayment } from "./queries.ts";

/** The customer sends the UTR number of their UPI payment, for the shop to check. */
export function UtrForm({ orderId }: { orderId: string }) {
  const send = useSubmitPayment(orderId);
  const [utr, setUtr] = useState("");
  const [error, setError] = useState<string>();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = Utr.safeParse(utr);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message);
    send.mutate(utr, {
      onSuccess: () => toast.success("Thank you! We'll check your payment shortly."),
      onError: (e) => setError(problemOf(e).message),
    });
  };

  return (
    <form onSubmit={submit} className="grid gap-4" noValidate>
      <Field
        label="UTR / UPI reference number"
        hint={
          utr.length > 12
            ? `That's ${utr.length} digits. The UTR number has exactly 12.`
            : utr && utr.length < 12
              ? `${utr.length} of 12 digits`
              : "The 12-digit number your UPI app shows after paying"
        }
        error={error}
      >
        <Input
          inputMode="numeric"
          autoComplete="off"
          placeholder="123456789012"
          value={utr}
          // Never cut to 12 digits: a longer number is the wrong one, and it can be sent only once.
          onChange={(e) => {
            setUtr(e.target.value.replace(/\D/g, ""));
            setError(undefined);
          }}
          className="tabular h-12 text-lg font-semibold tracking-widest placeholder:font-normal"
        />
      </Field>
      <div className="grid gap-2">
        <Button type="submit" size="lg" disabled={send.isPending}>
          {send.isPending ? "Sending…" : "Send UTR number"}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          You can send it only once, so please check it first.
        </p>
      </div>
    </form>
  );
}
