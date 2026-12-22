import type { RequestHandler } from "express";
import { Types } from "mongoose";
import { unauthorized } from "../lib/errors.ts";
import { Session } from "../modules/auth/session.model.ts";
import { verifyAccessToken } from "../modules/auth/tokens.ts";

export type AuthKind = "user" | "admin";

export interface UserAuth {
  userId: Types.ObjectId;
}

export interface AdminAuth {
  adminId: Types.ObjectId;
  /** The login on this device. Every phone or browser has its own. */
  sessionId: Types.ObjectId;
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

    const id = new Types.ObjectId(claims.sub);
    res.locals.auth =
      kind === "user"
        ? ({ userId: id } satisfies UserAuth)
        : ({ adminId: id, sessionId: new Types.ObjectId(claims.sid) } satisfies AdminAuth);
    next();
  };
}
