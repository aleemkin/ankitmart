import type { ConfirmationResult } from "firebase/auth";
import { ArrowLeft, LogOut } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { PersonName, Phone, type UserSession } from "#shared";
import { Brand } from "@/components/brand.tsx";
import { Field } from "@/components/field.tsx";
import { PhoneInput } from "@/components/phone-input.tsx";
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
import { CallShop } from "../CallShop.tsx";
import { safeNext } from "./next.ts";
import { useStartSession } from "./queries.ts";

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
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string>();
  const [blocked, setBlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const confirmation = useRef<ConfirmationResult>(null);
  // The code works only once: kept, so that logging in can be tried again if the API fails after it.
  const idToken = useRef<string>(null);
  const botCheck = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  // A login that couldn't be restored earlier may work now, without another SMS.
  useEffect(() => {
    void customerSession.restore();
  }, []);

  const clearError = () => {
    setError(undefined);
    setBlocked(false);
  };

  // Someone who arrives already logged in goes straight on. After a login here, `verify`
  // decides where to go, since a new customer first gives their name.
  if (status === "in" && step === "phone") return <Navigate to={next} replace />;

  const send = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!Phone.safeParse(phone).success) {
      setError("Enter a valid 10-digit mobile number");
      return;
    }
    if (!botCheck.current) return;
    setBusy(true);
    clearError();
    try {
      confirmation.current = await sendOtp(phone, botCheck.current);
      idToken.current = null;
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
    clearError();
    try {
      idToken.current ??= await confirmOtp(confirmation.current, otp);
      const session = await api.post<UserSession>("/auth/firebase", {
        idToken: idToken.current,
        client: "web",
      });
      if (session.needsName) setStep("name");
      startSession(session);
      if (!session.needsName) navigate(next, { replace: true });
    } catch (e) {
      if (!idToken.current) {
        // From confirmOtp, whose messages can be shown as they are.
        setError((e as Error).message);
        setCode("");
        return;
      }
      const { status, code: reason, message } = problemOf(e);
      setError(message);
      setBlocked(reason === "ACCOUNT_BLOCKED");
      // The API was down or busy: "Log in" sends the same proof again.
      if (status === 0 || status === 429 || status >= 500) return;
      idToken.current = null;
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
            {step === "phone" &&
              "We'll send a 6-digit code to your phone. New here? This also creates your account."}
            {step === "otp" && `Enter the code we sent to ${formatPhone(phone)}.`}
            {step === "name" && "So we know who we're delivering to."}
          </p>
        </div>

        {!phoneLoginReady && (
          <Notice tone="warning" className="mb-4">
            Phone login isn't set up on this website yet.
          </Notice>
        )}

        {step === "phone" && customerSession.endedByItself && (
          <Notice className="mb-4" icon={LogOut}>
            You've been logged out. Please log in again.
          </Notice>
        )}

        {step === "phone" && (
          <form onSubmit={(e) => void send(e)} className="grid gap-4" noValidate>
            <Field label="Mobile number" error={error}>
              <PhoneInput
                placeholder="98765 43210"
                value={phone}
                onChange={(next) => {
                  setPhone(next);
                  clearError();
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
                  // Not disabled instead: that closes the phone's keyboard, also for the next try.
                  if (busy) return;
                  setCode(value);
                  clearError();
                  if (value.length === 6) void verify(value);
                }}
                autoFocus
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
              {blocked && <CallShop className="w-fit" />}
            </div>
            <Button size="lg" disabled={busy || code.length !== 6} onClick={() => void verify()}>
              {busy ? "Checking…" : "Log in"}
            </Button>
            <div className="flex items-center justify-between text-sm">
              <Button
                variant="link"
                className="px-0"
                disabled={busy}
                onClick={() => {
                  setStep("phone");
                  clearError();
                }}
              >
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
                  clearError();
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
