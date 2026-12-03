// Everything that talks to Firebase is in this file, so tests can replace it with one vi.mock.
import { type App, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { config } from "../config.ts";
import { AppError, unauthorized } from "./errors.ts";

let app: App | undefined;

/**
 * The Firebase app, or undefined when FIREBASE_PROJECT_ID isn't set. In development, set
 * FIREBASE_AUTH_EMULATOR_HOST to use the Auth emulator (no real SMS).
 */
function firebase(): App | undefined {
  if (!config.FIREBASE_PROJECT_ID) return undefined;
  app ??= initializeApp({ projectId: config.FIREBASE_PROJECT_ID });
  return app;
}

/** Checks a Firebase phone-login ID token and returns who it belongs to. */
export async function verifyFirebaseIdToken(
  idToken: string,
): Promise<{ uid: string; phone: string }> {
  const fb = firebase();
  if (!fb) throw new AppError(500, "INTERNAL", "Phone login isn't set up on this server yet");

  let decoded: Awaited<ReturnType<ReturnType<typeof getAuth>["verifyIdToken"]>>;
  try {
    decoded = await getAuth(fb).verifyIdToken(idToken);
  } catch {
    throw unauthorized("Your login has expired. Please try again.");
  }
  if (!decoded.phone_number) throw unauthorized("Please log in with your phone number");
  return { uid: decoded.uid, phone: decoded.phone_number };
}
