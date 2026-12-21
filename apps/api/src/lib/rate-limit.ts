import type { Request, RequestHandler } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import { config } from "../config.ts";
import { AppError } from "./errors.ts";

/** The customer's IP. Cloudflare puts it in CF-Connecting-IP. */
function clientIp(req: Request): string {
  const cf = req.headers["cf-connecting-ip"];
  return (typeof cf === "string" && cf) || req.ip || "unknown";
}

function limiter(windowMinutes: number, limit: number): RequestHandler {
  return rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: (req) => ipKeyGenerator(clientIp(req)),
    skip: () => config.NODE_ENV === "test",
    handler: (_req, _res, next) => {
      next(new AppError(429, "RATE_LIMITED", "Too many tries. Please wait a few minutes."));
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
/** Admin password login: few tries, to stop password guessing. */
export const adminLoginLimit = limiter(15, 10);
/** Placing orders. */
export const orderLimit = limiter(1, 10);
/**
 * Sending a UTR and cancelling. Only stops floods: a customer who has just paid must not be
 * turned away because others on the same mobile network are ordering.
 */
export const orderUpdateLimit = limiter(1, 60);
