import type { ConfirmationResult } from "firebase/auth";
import { ArrowLeft } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { PersonName, type UserSession } from "#shared";
import { Brand } from "@/components/brand.tsx";
import { Field } from "@/components/field.tsx";
import { PrefixedInput } from "@/components/prefixed-input.tsx";
import { Notice } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp.tsx";
import { api, problemOf } from "@/lib/api.ts";
import { confirmOtp, phoneLoginReady, sendOtp } from "@/lib/firebase.ts";
import { formatPhone } from "@/lib/format.ts";
import { customerSession } from "@/lib/session.ts";
import { useSessionStatus } from "@/lib/session-hooks.ts";
import { useUpdateName } from "../account/queries.ts";
import { useStartSession } from "../queries.ts";
import { safeNext } from "./next.ts";

type Step = "phone" | "otp" | "name";
const RESEND_AFTER_SECONDS = 30;

export function LoginPage() {
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const navigate = useNavigate();
  const status = useSessionStatus(customerSession);
  const startSession = useStartSession();
  const updateName = useUpdateName();

  const [step, setStep] = useState<Step>("phone");
  const [digits, setDigits] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const confirmation = useRef<ConfirmationResult>(null);
  const botCheck = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  // Someone who arrives already logged in goes straight on. After a login here, `verify`
  // decides where to go, since a new customer first gives their name.
  if (status === "in" && step === "phone") return <Navigate to={next} replace />;

  const phone = `+91${digits}`;

  const send = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setError("Enter your 10-digit mobile number");
      return;
    }
    if (!botCheck.current) return;
    setBusy(true);
    setError(undefined);
    try {
      confirmation.current = await sendOtp(phone, botCheck.current);
      setStep("otp");
      setCode("");
      setResendIn(RESEND_AFTER_SECONDS);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const verify = async (otp = code) => {
    if (!confirmation.current || otp.length !== 6) return;
    setBusy(true);
    setError(undefined);
    try {
      const idToken = await confirmOtp(confirmation.current, otp);
      const session = await api.post<UserSession>("/auth/firebase", { idToken, client: "web" });
      if (session.needsName) setStep("name");
      startSession(session);
      if (!session.needsName) navigate(next, { replace: true });
    } catch (e) {
      setError(e instanceof Error && !("status" in e) ? e.message : problemOf(e).message);
      setCode("");
    } finally {
      setBusy(false);
    }
  };

  const saveName = (event: FormEvent) => {
    event.preventDefault();
    const parsed = PersonName.safeParse(name);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message);
      return;
    }
    updateName.mutate(parsed.data, { onSuccess: () => navigate(next, { replace: true }) });
  };

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-16 w-full max-w-md items-center gap-1 px-2">
          <Link
            to="/"
            aria-label="Back to the shop"
            className="flex size-11 items-center justify-center rounded-lg transition-colors hover:bg-muted focus-ring"
          >
            <ArrowLeft className="size-5" aria-hidden />
          </Link>
          <Brand tone="dark" markClassName="h-9" />
        </div>
      </header>
      <main className="mx-auto w-full max-w-md flex-1 px-4 pt-8 pb-10">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">
            {step === "name" ? "What's your name?" : "Log in with your phone"}
          </h1>
          <p className="mt-1 text-muted-foreground">
            {step === "phone" && "We'll send a 6-digit code to your phone."}
            {step === "otp" && `Enter the code we sent to ${formatPhone(phone)}.`}
            {step === "name" && "So we know who we're delivering to."}
          </p>
        </div>

        {!phoneLoginReady && (
          <Notice tone="warning" className="mb-4">
            Phone login isn't set up on this website yet.
          </Notice>
        )}

        {step === "phone" && (
          <form onSubmit={(e) => void send(e)} className="grid gap-4" noValidate>
            <Field label="Mobile number" error={error}>
              <PrefixedInput
                prefix="+91"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={10}
                placeholder="98765 43210"
                value={digits}
                onChange={(e) => {
                  setDigits(e.target.value.replace(/\D/g, "").slice(0, 10));
                  setError(undefined);
                }}
                autoFocus
              />
            </Field>
            <Button type="submit" size="lg" disabled={busy || !phoneLoginReady}>
              {busy ? "Sending code…" : "Send code"}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              By continuing, you agree to our{" "}
              <Link to="/privacy" className="underline">
                privacy policy
              </Link>
              .
            </p>
          </form>
        )}

        {step === "otp" && (
          <div className="grid gap-4">
            <div className="flex flex-col items-center gap-2">
              <InputOTP
                maxLength={6}
                value={code}
                onChange={(value) => {
                  setCode(value);
                  setError(undefined);
                  if (value.length === 6) void verify(value);
                }}
                autoFocus
                disabled={busy}
                aria-label="6-digit code"
                containerClassName="justify-center"
              >
                <InputOTPGroup>
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <InputOTPSlot key={i} index={i} className="size-12 text-lg" />
                  ))}
                </InputOTPGroup>
              </InputOTP>
              {error && (
                <p role="alert" className="text-sm font-medium text-destructive">
                  {error}
                </p>
              )}
            </div>
            <Button size="lg" disabled={busy || code.length !== 6} onClick={() => void verify()}>
              {busy ? "Checking…" : "Log in"}
            </Button>
            <div className="flex items-center justify-between text-sm">
              <Button variant="link" className="px-0" onClick={() => setStep("phone")}>
                Change number
              </Button>
              <Button
                variant="link"
                className="px-0"
                disabled={resendIn > 0 || busy}
                onClick={() => void send()}
              >
                {resendIn > 0 ? `Resend code in ${resendIn}s` : "Resend code"}
              </Button>
            </div>
          </div>
        )}

        {step === "name" && (
          <form onSubmit={saveName} className="grid gap-4" noValidate>
            <Field label="Your name" error={error}>
              <Input
                autoComplete="name"
                maxLength={60}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError(undefined);
                }}
                autoFocus
              />
            </Field>
            <Button type="submit" size="lg" disabled={updateName.isPending}>
              {updateName.isPending ? "Saving…" : "Continue"}
            </Button>
          </form>
        )}

        {/* Firebase's invisible check that a person, not a bot, is asking for the SMS. */}
        <div ref={botCheck} />
      </main>
    </div>
  );
}
