import { type Request, type Response, Router } from "express";
import type { Types } from "mongoose";
import {
  AccessToken,
  type ClientKind,
  FirebaseLoginBody,
  Ok,
  SessionBody,
  UserSession,
} from "#shared";
import { isProduction } from "../../config.ts";
import { iso } from "../../lib/mongo.ts";
import { defineRoute } from "../../lib/route.ts";
import { toMe } from "../users/users.service.ts";
import { createSession, endSession, loginWithFirebase, refreshSession } from "./auth.service.ts";
import { SESSION_DAYS, signAccessToken } from "./tokens.ts";

export const authRouter = Router();

// The website keeps its refresh token in an httpOnly cookie, which JavaScript can't read.
const COOKIE = "am_rt";

const baseCookie = { httpOnly: true, secure: isProduction, sameSite: "strict" as const, path: "/" };
const cookieOptions = { ...baseCookie, maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000 };

/** The refresh token: from the body for the app, from the cookie for the website. */
function refreshTokenOf(req: Request, body: SessionBody): string | undefined {
  if (body.client === "app") return body.refreshToken;
  const cookies = req.cookies as Record<string, string> | undefined;
  return cookies?.[COOKIE];
}

/** Issues an access token, and hands a new refresh token to the client the right way. */
async function issueTokens(
  res: Response,
  client: ClientKind,
  ownerId: Types.ObjectId,
  sessionId: string,
  refreshToken?: string,
): Promise<AccessToken> {
  const access = await signAccessToken({ sub: String(ownerId), sid: sessionId });
  if (refreshToken && client === "web") {
    res.cookie(COOKIE, refreshToken, cookieOptions);
  }
  return {
    accessToken: access.token,
    expiresAt: iso(access.expiresAt),
    ...(refreshToken && client === "app" && { refreshToken }),
  };
}

defineRoute(authRouter, {
  method: "post",
  path: "/auth/firebase",
  summary: "Log in with Firebase phone OTP (creates the account on first login)",
  tags: ["Auth"],
  body: FirebaseLoginBody,
  response: UserSession,
  handler: async ({ body, res }) => {
    const user = await loginWithFirebase(body.idToken);
    const session = await createSession(user._id);
    const tokens = await issueTokens(
      res,
      body.client,
      user._id,
      session.sessionId,
      session.refreshToken,
    );
    return { ...tokens, user: toMe(user) };
  },
});

defineRoute(authRouter, {
  method: "post",
  path: "/auth/refresh",
  summary: "Get a new access token",
  tags: ["Auth"],
  body: SessionBody,
  response: AccessToken,
  handler: async ({ body, req, res }) => {
    const { sessionId, ownerId } = await refreshSession(refreshTokenOf(req, body));
    return issueTokens(res, body.client, ownerId, sessionId);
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
    await endSession(refreshTokenOf(req, body));
    res.clearCookie(COOKIE, baseCookie);
    return { ok: true };
  },
});
