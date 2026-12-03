import { Router } from "express";
import { Me } from "#shared";
import { objectId } from "../../lib/mongo.ts";
import { defineRoute } from "../../lib/route.ts";
import { getMe, toMe } from "./users.service.ts";

export const usersRouter = Router();

defineRoute(usersRouter, {
  method: "get",
  path: "/me",
  summary: "The logged-in customer",
  tags: ["Account"],
  auth: "user",
  response: Me,
  handler: async ({ auth }) => toMe(await getMe(objectId(auth.userId))),
});
