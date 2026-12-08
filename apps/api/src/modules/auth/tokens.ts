import { createHash, randomBytes } from "node:crypto";
import { errors, jwtVerify, SignJWT } from "jose";
import { config } from "../../config.ts";
import type { OwnerType } from "./session.model.ts";

const secret = new TextEncoder().encode(config.JWT_SECRET);

/** Access tokens are short-lived; the client refreshes them with its refresh token. */
const ACCESS_TOKEN_MINUTES = 15;
export const SESSION_DAYS: Record<OwnerType, number> = { user: 90, admin: 30 };

interface AccessClaims {
  /** The user's or admin's id. */
  sub: string;
  kind: OwnerType;
  /** The session id, so logging out or blocking takes effect at once. */
  sid: string;
}

export async function signAccessToken(
  claims: AccessClaims,
): Promise<{ token: string; expiresAt: Date }> {
  const expiresAt = new Date(Date.now() + ACCESS_TOKEN_MINUTES * 60 * 1000);
  const token = await new SignJWT({ kind: claims.kind, sid: claims.sid })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(secret);
  return { token, expiresAt };
}

/** Returns the claims of a valid, unexpired token, or null. */
export async function verifyAccessToken(token: string): Promise<AccessClaims | null> {
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
    const { sub, kind, sid } = payload;
    if (typeof sub !== "string" || typeof sid !== "string") return null;
    if (kind !== "user" && kind !== "admin") return null;
    return { sub, kind, sid };
  } catch (err) {
    if (err instanceof errors.JOSEError) return null;
    throw err;
  }
}

export function newRefreshToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
