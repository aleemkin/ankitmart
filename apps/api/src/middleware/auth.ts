import type { RequestHandler } from "express";
import { unauthorized } from "../lib/errors.ts";
import { Session } from "../modules/auth/session.model.ts";
import { verifyAccessToken } from "../modules/auth/tokens.ts";

export interface UserAuth {
  userId: string;
  sessionId: string;
}

/**
 * Checks the `Authorization: Bearer <access token>` header and that its session still exists,
 * so logging out takes effect at once. Puts the result in res.locals.auth.
 */
export const authenticate: RequestHandler = async (req, res, next) => {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7).trim() : "";
  const claims = token ? await verifyAccessToken(token) : null;
  if (!claims) throw unauthorized();

  const alive = await Session.exists({
    _id: claims.sid,
    ownerId: claims.sub,
    expiresAt: { $gt: new Date() },
  });
  if (!alive) throw unauthorized();

  res.locals.auth = { userId: claims.sub, sessionId: claims.sid } satisfies UserAuth;
  next();
};
