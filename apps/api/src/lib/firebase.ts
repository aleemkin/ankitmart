// Everything that talks to Firebase is in this file, so tests can replace it with one vi.mock.
import { type App, applicationDefault, initializeApp } from "firebase-admin/app";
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
    ...(process.env.GOOGLE_APPLICATION_CREDENTIALS && { credential: applicationDefault() }),
  });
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

/** Deletes the Firebase user, so the phone number can sign up again as a new customer. */
export async function deleteFirebaseUser(uid: string): Promise<void> {
  const fb = firebase();
  if (!fb) return;
  try {
    await getAuth(fb).deleteUser(uid);
  } catch (err) {
    logger.error({ err, uid }, "Couldn't delete the Firebase user");
  }
}

export interface PushMessage {
  title: string;
  body: string;
  /** Extra values for the app, such as which order to open when the notification is tapped. */
  data?: Record<string, string>;
}

/**
 * Sends a push notification to these app installs. Never throws: a failed push must never
 * fail the order or payment that caused it. Returns tokens that are no longer valid.
 */
export async function sendPush(tokens: string[], message: PushMessage): Promise<string[]> {
  if (tokens.length === 0) return [];
  const fb = firebase();
  if (!fb || !process.env.GOOGLE_APPLICATION_CREDENTIALS) {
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
    return result.responses.flatMap((response, i) => {
      const code = response.error?.code;
      const gone =
        code === "messaging/registration-token-not-registered" ||
        code === "messaging/invalid-registration-token";
      return gone && tokens[i] ? [tokens[i]] : [];
    });
  } catch (err) {
    logger.error({ err }, "Push notification failed");
    return [];
  }
}
