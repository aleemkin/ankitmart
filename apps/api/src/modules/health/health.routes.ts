import { Router } from "express";
import { z } from "zod";
import { defineRoute } from "../../lib/route.ts";

const Health = z.object({ status: z.literal("ok") }).meta({ id: "Health" });

export const healthRouter = Router();

defineRoute(healthRouter, {
  method: "get",
  path: "/health",
  summary: "Check that the API is up",
  tags: ["System"],
  response: Health,
  handler: () => ({ status: "ok" }),
});
