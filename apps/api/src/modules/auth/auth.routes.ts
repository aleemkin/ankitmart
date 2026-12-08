import { type Request, type Response, Router } from "express";
import type { Types } from "mongoose";
import {
  AccessToken,
  AdminLoginBody,
  AdminSession,
  type ClientKind,
  FirebaseLoginBody,
  Ok,
  SessionBody,
  UserSession,
} from "#shared";
import { isProduction } from "../../config.ts";
import { iso } from "../../lib/mongo.ts";
import { adminLoginLimit, loginLimit, refreshLimit } from "../../lib/rate-limit.ts";
import { defineRoute } from "../../lib/route.ts";
import { User } from "../users/user.model.ts";
import { toMe } from "../users/users.service.ts";
import { Admin } from "./admin.model.ts";
import {
  createSession,
  endSession,
  loginAdmin,
  loginWithFirebase,
  refreshSession,
} from "./auth.service.ts";
import type { OwnerType } from "./session.model.ts";
import { SESSION_DAYS, signAccessToken } from "./tokens.ts";

export const authRouter = Router();

// The website keeps its refresh token in an httpOnly cookie, which JavaScript can't read.
// Customer and admin sessions use different cookies, so one never logs the other out.
const COOKIE: Record<OwnerType, string> = { user: "am_rt", admin: "am_admin_rt" };

const baseCookie = { httpOnly: true, secure: isProduction, sameSite: "strict" as const, path: "/" };

function cookieOptions(ownerType: OwnerType) {
  return { ...baseCookie, maxAge: SESSION_DAYS[ownerType] * 24 * 60 * 60 * 1000 };
}

/** The refresh token: from the body for the app, from the cookie for the website. */
function refreshTokenOf(req: Request, ownerType: OwnerType, body: SessionBody): string | undefined {
  if (body.client === "app") return body.refreshToken;
  const cookies = req.cookies as Record<string, string> | undefined;
  return cookies?.[COOKIE[ownerType]];
}

/** Issues an access token, and hands a new refresh token to the client the right way. */
async function issueTokens(
  res: Response,
  client: ClientKind,
  ownerType: OwnerType,
  ownerId: Types.ObjectId,
  sessionId: string,
  refreshToken?: string,
): Promise<AccessToken> {
  const access = await signAccessToken({ sub: String(ownerId), kind: ownerType, sid: sessionId });
  if (refreshToken && client === "web") {
    res.cookie(COOKIE[ownerType], refreshToken, cookieOptions(ownerType));
  }
  return {
    accessToken: access.token,
    expiresAt: iso(access.expiresAt),
    ...(refreshToken && client === "app" && { refreshToken }),
  };
}

// ── Customers ────────────────────────────────────────────────────────────────────────────────

defineRoute(authRouter, {
  method: "post",
  path: "/auth/firebase",
  summary: "Log in with Firebase phone OTP (creates the account on first login)",
  tags: ["Auth"],
  middleware: [loginLimit],
  body: FirebaseLoginBody,
  response: UserSession,
  handler: async ({ body, res }) => {
    const user = await loginWithFirebase(body.idToken);
    const session = await createSession("user", user._id);
    const tokens = await issueTokens(
      res,
      body.client,
      "user",
      user._id,
      session.sessionId,
      session.refreshToken,
    );
    return { ...tokens, user: toMe(user), needsName: !user.name };
  },
});

defineRoute(authRouter, {
  method: "post",
  path: "/auth/refresh",
  summary: "Get a new access token",
  tags: ["Auth"],
  middleware: [refreshLimit],
  body: SessionBody,
  response: AccessToken,
  handler: async ({ body, req, res }) => {
    const { sessionId, ownerId } = await refreshSession("user", refreshTokenOf(req, "user", body));
    return issueTokens(res, body.client, "user", ownerId, sessionId);
  },
});

defineRoute(authRouter, {
  method: "post",
  path: "/auth/logout",
  summary: "Log out this device",
  tags: ["Auth"],
  body: SessionBody,
  response: Ok,
  handler: async ({ body, req, res }) => {
    const userId = await endSession("user", refreshTokenOf(req, "user", body));
    if (userId && body.fcmToken) {
      await User.updateOne({ _id: userId }, { $pull: { fcmTokens: body.fcmToken } });
    }
    res.clearCookie(COOKIE.user, baseCookie);
    return { ok: true };
  },
});

// ── Admin ────────────────────────────────────────────────────────────────────────────────────

defineRoute(authRouter, {
  method: "post",
  path: "/admin/auth/login",
  summary: "Admin login with username and password",
  tags: ["Admin: auth"],
  middleware: [adminLoginLimit],
  body: AdminLoginBody,
  response: AdminSession,
  handler: async ({ body, res }) => {
    const admin = await loginAdmin(body.username, body.password);
    const session = await createSession("admin", admin._id);
    const tokens = await issueTokens(
      res,
      body.client,
      "admin",
      admin._id,
      session.sessionId,
      session.refreshToken,
    );
    return { ...tokens, admin: { id: String(admin._id), username: admin.username } };
  },
});

defineRoute(authRouter, {
  method: "post",
  path: "/admin/auth/refresh",
  summary: "Get a new admin access token",
  tags: ["Admin: auth"],
  middleware: [refreshLimit],
  body: SessionBody,
  response: AccessToken,
  handler: async ({ body, req, res }) => {
    const { sessionId, ownerId } = await refreshSession(
      "admin",
      refreshTokenOf(req, "admin", body),
    );
    return issueTokens(res, body.client, "admin", ownerId, sessionId);
  },
});

defineRoute(authRouter, {
  method: "post",
  path: "/admin/auth/logout",
  summary: "Log the admin out of this device",
  tags: ["Admin: auth"],
  body: SessionBody,
  response: Ok,
  handler: async ({ body, req, res }) => {
    const adminId = await endSession("admin", refreshTokenOf(req, "admin", body));
    if (adminId && body.fcmToken) {
      await Admin.updateOne({ _id: adminId }, { $pull: { fcmTokens: body.fcmToken } });
    }
    res.clearCookie(COOKIE.admin, baseCookie);
    return { ok: true };
  },
});
