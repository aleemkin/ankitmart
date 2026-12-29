// Everything that talks to Firebase is in this file, so tests can replace it with one vi.mock.
import { readFile } from "node:fs/promises";
import { type App, cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getMessaging } from "firebase-admin/messaging";
import { config, isProduction } from "../config.ts";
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
 * Tries the service account key at startup. Throws if the file can't be read, or in production if
 * it belongs to another Firebase project, because then no customer could log in. A key that Google
 * refuses is only logged: customers can still log in and order, but push notifications and
 * account deletion don't work until it's replaced.
 */
export async function checkFirebaseKey(): Promise<void> {
  // Development runs without a key.
  if (!config.GOOGLE_APPLICATION_CREDENTIALS) return;
  const credential = firebase()?.options.credential;
  const key = JSON.parse(await readFile(config.GOOGLE_APPLICATION_CREDENTIALS, "utf8")) as {
    project_id?: string;
  };
  if (isProduction && key.project_id !== config.FIREBASE_PROJECT_ID) {
    throw new Error(
      `FIREBASE_PROJECT_ID is ${config.FIREBASE_PROJECT_ID}, but the key file belongs to ${key.project_id}. They must be the same project.`,
    );
  }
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
  } catch (err) {
    throw loginProblem(err as { code?: string; message: string });
  }
  if (!decoded.phone_number) throw unauthorized("Please log in with your phone number");
  return { uid: decoded.uid, phone: decoded.phone_number };
}

/**
 * Why a login token wasn't accepted. Firebase gives the same code for a bad token and for
 * certificates it couldn't download, so only the start of the message tells them apart. The log
 * says why, never the token.
 */
function loginProblem({ code, message }: { code?: string; message: string }): AppError {
  if (/^(Decoding )?Firebase ID token |^verifyIdToken\(\) expects /.test(message)) {
    logger.warn({ code, reason: message }, "Firebase login token refused");
    return unauthorized(
      code === "auth/id-token-expired"
        ? "Your login has expired. Please try again."
        : "We couldn't log you in. Please try again.",
    );
  }
  logger.error({ code, reason: message }, "Firebase logins can't be checked");
  return new AppError(
    503,
    "INTERNAL",
    "Login isn't working right now. Please try again in a few minutes, or call the shop.",
  );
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
  /** A newer push with the same tag replaces the older one on the phone. */
  tag?: string;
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
      // No collapseKey: Firebase keeps only four of them for a phone that is offline.
      android: {
        priority: "high",
        notification: { channelId: "orders", ...(message.tag && { tag: message.tag }) },
      },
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
