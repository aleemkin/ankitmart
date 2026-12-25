// Everything that talks to Firebase is in this file, so tests can replace it with one vi.mock.
import { type App, cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getMessaging } from "firebase-admin/messaging";
import { config } from "../config.ts";
import { AppError, unauthorized } from "./errors.ts";
import { logger } from "./logger.ts";

let app: App | undefined;

/**
 * The Firebase app, or undefined when FIREBASE_PROJECT_ID isn't set.
 * - Development: set FIREBASE_AUTH_EMULATOR_HOST to use the Auth emulator (no real SMS).
 * - Production: set GOOGLE_APPLICATION_CREDENTIALS to the service account file.
 */
function firebase(): App | undefined {
  if (!config.FIREBASE_PROJECT_ID) return undefined;
  app ??= initializeApp({
    projectId: config.FIREBASE_PROJECT_ID,
    ...(config.GOOGLE_APPLICATION_CREDENTIALS && {
      credential: cert(config.GOOGLE_APPLICATION_CREDENTIALS),
    }),
  });
  return app;
}

/**
 * Tries the service account key at startup. Throws if the file can't be read. A key that Google
 * refuses is only logged: customers can still log in and order, but push notifications and
 * account deletion don't work until it's replaced.
 */
export async function checkFirebaseKey(): Promise<void> {
  // Development runs without a key.
  if (!config.GOOGLE_APPLICATION_CREDENTIALS) return;
  const credential = firebase()?.options.credential;
  try {
    await credential?.getAccessToken();
  } catch (err) {
    logger.error({ err }, "Firebase refused the service account key, or can't be reached");
  }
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

/** Deletes the Firebase user. One that is already gone is fine, so this can be tried again. */
export async function deleteFirebaseUser(uid: string): Promise<void> {
  const fb = firebase();
  if (!fb) return;
  try {
    await getAuth(fb).deleteUser(uid);
  } catch (err) {
    if ((err as { code?: string }).code !== "auth/user-not-found") throw err;
  }
}

export interface PushMessage {
  title: string;
  body: string;
  /** Extra values for the app, such as which order to open when the notification is tapped. */
  data?: Record<string, string>;
}

/** The app was uninstalled, or its token was replaced. */
const TOKEN_GONE = new Set([
  "messaging/registration-token-not-registered",
  "messaging/invalid-registration-token",
]);

/**
 * Sends a push notification to these app installs. Never throws: a failed push must never
 * fail the order or payment that caused it. Returns tokens that are no longer valid.
 */
export async function sendPush(tokens: string[], message: PushMessage): Promise<string[]> {
  if (tokens.length === 0) return [];
  const fb = firebase();
  if (!fb || !config.GOOGLE_APPLICATION_CREDENTIALS) {
    logger.debug({ message, devices: tokens.length }, "Push skipped (Firebase isn't set up)");
    return [];
  }

  try {
    const result = await getMessaging(fb).sendEachForMulticast({
      tokens,
      notification: { title: message.title, body: message.body },
      ...(message.data && { data: message.data }),
      android: { priority: "high", notification: { channelId: "orders" } },
    });
    // Failures come back one per token; they aren't thrown.
    return tokens.filter((_token, i) => {
      const err = result.responses[i]?.error;
      const gone = err !== undefined && TOKEN_GONE.has(err.code);
      if (err && !gone) logger.error({ err }, "Push notification failed");
      return gone;
    });
  } catch (err) {
    logger.error({ err }, "Push notification failed");
    return [];
  }
}
