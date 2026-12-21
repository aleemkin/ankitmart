import { Router } from "express";
import { z } from "zod";
import { isDbConnected } from "../../lib/db.ts";
import { AppError } from "../../lib/errors.ts";
import { defineRoute } from "../../lib/route.ts";

const Health = z.object({ status: z.literal("ok") }).meta({ id: "Health" });

export const healthRouter = Router();

defineRoute(healthRouter, {
  method: "get",
  path: "/health",
  summary: "Check that the API and its database are up. 503 when the database is down",
  tags: ["System"],
  response: Health,
  handler: () => {
    if (!isDbConnected()) throw new AppError(503, "INTERNAL", "The database is down");
    return { status: "ok" };
  },
});
