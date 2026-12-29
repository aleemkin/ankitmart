import { type FormEvent, useRef, useState } from "react";
import { Utr } from "#shared";
import { Field } from "@/components/field.tsx";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { problemOf } from "@/lib/api.ts";
import { useSubmitPayment } from "./queries.ts";

/** The customer sends the UTR number of their UPI payment, for the shop to check. */
export function UtrForm({
  orderId,
  utr,
  onChange,
}: {
  orderId: string;
  utr: string;
  onChange: (utr: string) => void;
}) {
  const send = useSubmitPayment(orderId);
  const [error, setError] = useState<string>();
  const [asking, setAsking] = useState(false);
  const sending = useRef(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = Utr.safeParse(utr);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message);
    setAsking(true);
  };

  const confirm = () => {
    // The button stays for a moment while the question closes. Sent twice, the second is refused.
    if (sending.current) return;
    sending.current = true;
    send.mutate(utr, {
      onError: (e) => setError(problemOf(e).message),
      onSettled: () => {
        sending.current = false;
      },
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
            onChange(e.target.value.replace(/\D/g, ""));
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
      <AlertDialog open={asking} onOpenChange={setAsking}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Is this UTR number right?</AlertDialogTitle>
            <AlertDialogDescription>
              <strong className="tabular mb-2 block text-xl text-foreground">
                {utr.replace(/(\d{4})(?=\d)/g, "$1 ")}
              </strong>
              You can send it only once, and it can't be changed after that.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Check again</AlertDialogCancel>
            <AlertDialogAction onClick={confirm}>Yes, send it</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}
