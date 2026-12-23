// Firebase phone login. Loaded only on the login page, so shop pages don't download it.
import type { Auth, ConfirmationResult, RecaptchaVerifier } from "firebase/auth";
import { env } from "./env.ts";

export const phoneLoginReady = Boolean(env.firebase.apiKey && env.firebase.projectId);

let authPromise: Promise<Auth> | undefined;

function getFirebaseAuth(): Promise<Auth> {
  authPromise ??= (async () => {
    const [{ initializeApp }, firebaseAuth] = await Promise.all([
      import("firebase/app"),
      import("firebase/auth"),
    ]);
    const app = initializeApp(env.firebase);
    // Firebase is only used to prove the phone number; the API keeps the login, so Firebase
    // doesn't need to remember anything in the browser.
    const auth = firebaseAuth.initializeAuth(app, {
      persistence: firebaseAuth.inMemoryPersistence,
    });
    if (env.authEmulator) {
      firebaseAuth.connectAuthEmulator(auth, env.authEmulator, { disableWarnings: true });
      auth.settings.appVerificationDisabledForTesting = true;
    }
    return auth;
  })();
  return authPromise;
}

async function loadFirebase() {
  try {
    const auth = await getFirebaseAuth();
    return { auth, ...(await import("firebase/auth")) };
  } catch {
    // The download failed: forget it, so the next try downloads again. It fails without internet,
    // but also when the site was updated while this page was open.
    authPromise = undefined;
    throw new Error("Can't connect. Check your internet and try again, or reload the page.");
  }
}

let verifier: RecaptchaVerifier | undefined;

/** Sends the OTP by SMS. `container` holds Firebase's invisible bot check. */
export async function sendOtp(phone: string, container: HTMLElement): Promise<ConfirmationResult> {
  const { auth, RecaptchaVerifier, signInWithPhoneNumber } = await loadFirebase();
  verifier?.clear();
  verifier = new RecaptchaVerifier(auth, container, { size: "invisible" });
  try {
    return await signInWithPhoneNumber(auth, phone, verifier);
  } catch (error) {
    verifier.clear();
    verifier = undefined;
    throw new Error(otpErrorMessage(error, "send"));
  }
}

/** Checks the OTP and returns the Firebase ID token to send to the API. */
export async function confirmOtp(confirmation: ConfirmationResult, code: string): Promise<string> {
  try {
    const credential = await confirmation.confirm(code);
    return await credential.user.getIdToken();
  } catch (error) {
    throw new Error(otpErrorMessage(error, "check"));
  }
}

function otpErrorMessage(error: unknown, doing: "send" | "check"): string {
  const code = typeof error === "object" && error && "code" in error ? String(error.code) : "";
  switch (code) {
    case "auth/invalid-phone-number":
      return "Enter a valid 10-digit mobile number";
    case "auth/invalid-verification-code":
      return "That code is wrong. Please check the SMS and try again.";
    case "auth/code-expired":
      return "That code has expired. Please ask for a new one.";
    case "auth/too-many-requests":
    case "auth/quota-exceeded":
      return "Too many tries. Please wait a few minutes and try again.";
    case "auth/network-request-failed":
      return "Can't connect. Check your internet and try again.";
    default:
      return `Couldn't ${doing} the code. Please try again.`;
  }
}
