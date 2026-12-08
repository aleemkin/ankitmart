import type { RequestHandler } from "express";
import { unauthorized } from "../lib/errors.ts";
import { Session } from "../modules/auth/session.model.ts";
import { verifyAccessToken } from "../modules/auth/tokens.ts";

export type AuthKind = "user" | "admin";

export interface UserAuth {
  kind: "user";
  userId: string;
  sessionId: string;
}

export interface AdminAuth {
  kind: "admin";
  adminId: string;
  sessionId: string;
}

/**
 * Checks the `Authorization: Bearer <access token>` header and that its session still exists,
 * so logging out or blocking a customer takes effect at once. Puts the result in res.locals.auth.
 */
export function authenticate(kind: AuthKind): RequestHandler {
  return async (req, res, next) => {
    const header = req.headers.authorization;
    const token = header?.startsWith("Bearer ") ? header.slice(7).trim() : "";
    const claims = token ? await verifyAccessToken(token) : null;
    if (!claims || claims.kind !== kind) throw unauthorized();

    const alive = await Session.exists({
      _id: claims.sid,
      ownerId: claims.sub,
      ownerType: kind,
      expiresAt: { $gt: new Date() },
    });
    if (!alive) throw unauthorized();

    res.locals.auth =
      kind === "user"
        ? ({ kind, userId: claims.sub, sessionId: claims.sid } satisfies UserAuth)
        : ({ kind, adminId: claims.sub, sessionId: claims.sid } satisfies AdminAuth);
    next();
  };
}
