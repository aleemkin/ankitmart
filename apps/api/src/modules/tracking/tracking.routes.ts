import { Router } from "express";
import { AdminLocationBody, LocationUpdateResult, Ok } from "#shared";
import { defineRoute } from "../../lib/route.ts";
import { stopSharingLocation, updateAdminLocation } from "./tracking.service.ts";

/** The admin's live location while delivering. Customers see it at /orders/:id/tracking. */
export const trackingRouter = Router();

defineRoute(trackingRouter, {
  method: "post",
  path: "/admin/location",
  summary: "The admin's position while delivering (about every 20 seconds)",
  tags: ["Admin: delivery"],
  auth: "admin",
  body: AdminLocationBody,
  response: LocationUpdateResult,
  handler: async ({ auth, body }) => ({
    keepSharing: await updateAdminLocation(auth.sessionId, body),
  }),
});

defineRoute(trackingRouter, {
  method: "delete",
  path: "/admin/location",
  summary: "Stop sharing the admin's position, if this phone is the one sharing",
  tags: ["Admin: delivery"],
  auth: "admin",
  response: Ok,
  handler: async ({ auth }) => {
    await stopSharingLocation(auth.sessionId);
    return { ok: true };
  },
});
