import { type Request, type Response, Router } from "express";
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
import { removePushTokens } from "../notifications/notifications.service.ts";
import { stopSharingLocation } from "../tracking/tracking.service.ts";
import { toMe } from "../users/users.service.ts";
import {
  type ActiveSession,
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
  session: ActiveSession,
): Promise<AccessToken> {
  const { sessionId, ownerId, refreshToken } = session;
  const access = await signAccessToken({ sub: String(ownerId), kind: ownerType, sid: sessionId });
  if (refreshToken && client === "web") {
    res.cookie(COOKIE[ownerType], refreshToken, cookieOptions(ownerType));
  }
  return {
    accessToken: access.token,
    expiresAt: iso(access.expiresAt),
    ...(client === "app" && { refreshToken }),
  };
}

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
    const tokens = await issueTokens(
      res,
      body.client,
      "user",
      await createSession("user", user._id),
    );
    return { ...tokens, user: toMe(user), needsName: !user.name };
  },
});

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
    const tokens = await issueTokens(
      res,
      body.client,
      "admin",
      await createSession("admin", admin._id),
    );
    return { ...tokens, admin: { id: String(admin._id), username: admin.username } };
  },
});

// Renewing and ending a session work the same for customers and the admin.
for (const { ownerType, path, tags } of [
  { ownerType: "user", path: "/auth", tags: ["Auth"] },
  { ownerType: "admin", path: "/admin/auth", tags: ["Admin: auth"] },
] as const) {
  defineRoute(authRouter, {
    method: "post",
    path: `${path}/refresh`,
    summary: "Get a new access token",
    tags: [...tags],
    middleware: [refreshLimit],
    body: SessionBody,
    response: AccessToken,
    handler: async ({ body, req, res }) => {
      const session = await refreshSession(ownerType, refreshTokenOf(req, ownerType, body));
      return issueTokens(res, body.client, ownerType, session);
    },
  });

  defineRoute(authRouter, {
    method: "post",
    path: `${path}/logout`,
    summary: "Log out this device",
    tags: [...tags],
    body: SessionBody,
    response: Ok,
    handler: async ({ body, req, res }) => {
      const ended = await endSession(ownerType, refreshTokenOf(req, ownerType, body));
      if (ended && body.fcmToken) {
        await removePushTokens(ownerType, ended.ownerId, [body.fcmToken]);
      }
      // The app stops sharing before it logs out, but that request can get lost.
      if (ended && ownerType === "admin") await stopSharingLocation(ended.sessionId);
      res.clearCookie(COOKIE[ownerType], baseCookie);
      return { ok: true };
    },
  });
}
