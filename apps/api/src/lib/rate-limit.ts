import type { Request, RequestHandler } from "express";
import { ipKeyGenerator, type Options, rateLimit } from "express-rate-limit";
import { config } from "../config.ts";
import { AppError } from "./errors.ts";

/** The customer's IP. Cloudflare puts it in CF-Connecting-IP. */
function clientIp(req: Request): string {
  const cf = req.headers["cf-connecting-ip"];
  return (typeof cf === "string" && cf) || req.ip || "unknown";
}

function limiter(
  windowMinutes: number,
  limit: number,
  options: Pick<Options, "skipSuccessfulRequests"> = { skipSuccessfulRequests: false },
): RequestHandler {
  const wait = windowMinutes === 1 ? "a minute" : `${windowMinutes} minutes`;
  return rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    ...options,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: (req) => ipKeyGenerator(clientIp(req)),
    skip: () => config.NODE_ENV === "test",
    handler: (_req, _res, next) => {
      next(new AppError(429, "RATE_LIMITED", `Too many tries. Please wait ${wait} and try again.`));
    },
  });
}

/** Customer login (the phone code itself is checked and limited by Firebase). */
export const loginLimit = limiter(15, 30);
/**
 * Renewing a session. It needs a valid refresh token, so the limit only stops floods; it is
 * generous because many phones share one IP address (mobile carriers' NAT), and every page load
 * renews.
 */
export const refreshLimit = limiter(15, 600);
/** Admin password login: few tries, to stop password guessing. Correct logins don't count. */
export const adminLoginLimit = limiter(15, 10, { skipSuccessfulRequests: true });
/** Placing orders. */
export const orderLimit = limiter(1, 10);
/**
 * Sending a UTR and cancelling. Only stops floods: a customer who has just paid must not be
 * turned away because others on the same mobile network are ordering.
 */
export const orderUpdateLimit = limiter(1, 60);
