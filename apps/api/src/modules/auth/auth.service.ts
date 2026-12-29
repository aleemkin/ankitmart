import argon2 from "argon2";
import type { Types } from "mongoose";
import { Phone } from "#shared";
import { AppError, unauthorized } from "../../lib/errors.ts";
import { verifyFirebaseIdToken } from "../../lib/firebase.ts";
import { isDuplicateKey } from "../../lib/mongo.ts";
import { User, type UserDoc } from "../users/user.model.ts";
import { Admin, type AdminDoc } from "./admin.model.ts";
import { type OwnerType, Session } from "./session.model.ts";
import { hashToken, newRefreshToken, SESSION_DAYS } from "./tokens.ts";

export interface ActiveSession {
  sessionId: string;
  ownerId: Types.ObjectId;
  /** Only for a new session. Renewing keeps the token the client already has. */
  refreshToken?: string;
}

const blocked = () =>
  new AppError(403, "ACCOUNT_BLOCKED", "Your account is blocked. Please call the shop.");

export async function createSession(
  ownerType: OwnerType,
  ownerId: Types.ObjectId,
): Promise<ActiveSession> {
  const refreshToken = newRefreshToken();
  const session = await Session.create({
    ownerId,
    ownerType,
    refreshTokenHash: hashToken(refreshToken),
    expiresAt: sessionExpiry(ownerType),
  });
  return { sessionId: String(session._id), ownerId, refreshToken };
}

/**
 * Checks a refresh token and keeps its session alive for another full period, so a customer
 * who uses the app at least every 90 days stays logged in.
 */
export async function refreshSession(
  ownerType: OwnerType,
  refreshToken: string | undefined,
): Promise<ActiveSession> {
  if (!refreshToken) throw unauthorized();
  const session = await Session.findOneAndUpdate(
    { refreshTokenHash: hashToken(refreshToken), ownerType, expiresAt: { $gt: new Date() } },
    { $set: { expiresAt: sessionExpiry(ownerType) } },
    { returnDocument: "after", lean: true },
  );
  if (!session) throw unauthorized();

  if (ownerType === "user") {
    const user = await User.findById(session.ownerId, { isBlocked: 1 }).lean();
    if (!user || user.isBlocked) {
      await Session.deleteOne({ _id: session._id });
      throw user ? blocked() : unauthorized();
    }
  }
  return { sessionId: String(session._id), ownerId: session.ownerId };
}

/** Deletes the session of this refresh token. Returns which it was. */
export async function endSession(
  ownerType: OwnerType,
  refreshToken: string | undefined,
): Promise<{ sessionId: Types.ObjectId; ownerId: Types.ObjectId } | undefined> {
  if (!refreshToken) return undefined;
  const session = await Session.findOneAndDelete({
    refreshTokenHash: hashToken(refreshToken),
    ownerType,
  }).lean();
  return session ? { sessionId: session._id, ownerId: session.ownerId } : undefined;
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

  if (user.isBlocked) throw blocked();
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

// Checked when the username doesn't exist, so a wrong username takes as long as a wrong
// password and doesn't reveal which one was wrong.
let dummyHash: Promise<string> | undefined;

export async function loginAdmin(username: string, password: string): Promise<AdminDoc> {
  // Phones like to start with a capital letter: "Ankit" is "ankit".
  const admin = await Admin.findOne({ username }).collation({ locale: "en", strength: 2 }).lean();
  dummyHash ??= argon2.hash("not-the-password");
  const ok = admin
    ? await argon2.verify(admin.passwordHash, password)
    : await argon2.verify(await dummyHash, password).then(() => false);
  if (!admin || !ok) throw new AppError(401, "UNAUTHORIZED", "Wrong username or password");
  return admin;
}

function sessionExpiry(ownerType: OwnerType): Date {
  return new Date(Date.now() + SESSION_DAYS[ownerType] * 24 * 60 * 60 * 1000);
}
