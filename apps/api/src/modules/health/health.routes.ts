import { Router } from "express";
import { z } from "zod";
import { isDbConnected } from "../../lib/db.ts";
import { defineRoute } from "../../lib/route.ts";

const Health = z
  .object({
    status: z.literal("ok"),
    db: z.enum(["up", "down"]),
  })
  .meta({ id: "Health" });

export const healthRouter = Router();

defineRoute(healthRouter, {
  method: "get",
  path: "/health",
  summary: "Check that the API and its database are up",
  tags: ["System"],
  response: Health,
  handler: () => ({ status: "ok", db: isDbConnected() ? "up" : "down" }),
});
