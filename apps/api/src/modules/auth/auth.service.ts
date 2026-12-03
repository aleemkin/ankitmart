import type { Types } from "mongoose";
import { Phone } from "#shared";
import { AppError, unauthorized } from "../../lib/errors.ts";
import { verifyFirebaseIdToken } from "../../lib/firebase.ts";
import { isDuplicateKey } from "../../lib/mongo.ts";
import { User, type UserDoc } from "../users/user.model.ts";
import { Session } from "./session.model.ts";
import { hashToken, newRefreshToken, SESSION_DAYS } from "./tokens.ts";

interface NewSession {
  sessionId: string;
  refreshToken: string;
}

export async function createSession(ownerId: Types.ObjectId): Promise<NewSession> {
  const refreshToken = newRefreshToken();
  const session = await Session.create({
    ownerId,
    refreshTokenHash: hashToken(refreshToken),
    expiresAt: sessionExpiry(),
  });
  return { sessionId: String(session._id), refreshToken };
}

/**
 * Checks a refresh token and keeps its session alive for another full period, so a customer
 * who uses the app at least every 90 days stays logged in.
 */
export async function refreshSession(
  refreshToken: string | undefined,
): Promise<{ sessionId: string; ownerId: Types.ObjectId }> {
  if (!refreshToken) throw unauthorized();
  const session = await Session.findOneAndUpdate(
    { refreshTokenHash: hashToken(refreshToken), expiresAt: { $gt: new Date() } },
    { $set: { expiresAt: sessionExpiry() } },
    { returnDocument: "after", lean: true },
  );
  if (!session) throw unauthorized();

  return { sessionId: String(session._id), ownerId: session.ownerId };
}

/** Deletes the session of this refresh token. */
export async function endSession(refreshToken: string | undefined): Promise<void> {
  if (!refreshToken) return;
  await Session.deleteOne({ refreshTokenHash: hashToken(refreshToken) });
}

/** Logs a customer in with a Firebase phone-login token, creating their account if new. */
export async function loginWithFirebase(idToken: string): Promise<UserDoc> {
  const { uid, phone } = await verifyFirebaseIdToken(idToken);
  if (!Phone.safeParse(phone).success) {
    throw new AppError(403, "FORBIDDEN", "Please log in with an Indian mobile number");
  }

  const user =
    (await User.findOne({ firebaseUid: uid }).lean()) ??
    // The same phone with a new Firebase account: the phone was verified by OTP, so it's theirs.
    (await User.findOneAndUpdate(
      { phone },
      { $set: { firebaseUid: uid } },
      { returnDocument: "after", lean: true },
    )) ??
    (await createUser(uid, phone));

  return user;
}

async function createUser(firebaseUid: string, phone: string): Promise<UserDoc> {
  try {
    return (await User.create({ firebaseUid, phone })).toObject();
  } catch (err) {
    // Two logins at the same moment: use the account the other one created.
    if (!isDuplicateKey(err)) throw err;
    const existing = await User.findOne({ firebaseUid }).lean();
    if (!existing) throw err;
    return existing;
  }
}

function sessionExpiry(): Date {
  return new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
}
