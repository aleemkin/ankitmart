import { Router } from "express";
import { z } from "zod";
import { AdminNotificationList, FcmTokenBody, Id, Ok } from "#shared";
import { objectId } from "../../lib/mongo.ts";
import { defineRoute } from "../../lib/route.ts";
import {
  addPushToken,
  clearAdminNotifications,
  dismissAdminNotification,
  listAdminNotifications,
  toAdminNotification,
} from "./notifications.service.ts";

export const adminRouter = Router();

const ById = z.object({ id: Id });

defineRoute(adminRouter, {
  method: "post",
  path: "/admin/fcm-token",
  summary: "Save this phone's push token (Android app in admin mode)",
  tags: ["Admin: notifications"],
  auth: "admin",
  body: FcmTokenBody,
  response: Ok,
  handler: async ({ auth, body }) => {
    await addPushToken("admin", objectId(auth.adminId), body.token);
    return { ok: true };
  },
});

// ── Notices in the website admin panel ───────────────────────────────────────────────────────

defineRoute(adminRouter, {
  method: "get",
  path: "/admin/notifications",
  summary: "Notices about new orders, UPI payments and cancellations, newest first",
  tags: ["Admin: notifications"],
  auth: "admin",
  response: AdminNotificationList,
  handler: async () => ({ items: (await listAdminNotifications()).map(toAdminNotification) }),
});

defineRoute(adminRouter, {
  method: "delete",
  path: "/admin/notifications/:id",
  summary: "Dismiss one notice",
  tags: ["Admin: notifications"],
  auth: "admin",
  params: ById,
  response: Ok,
  handler: async ({ params }) => {
    await dismissAdminNotification(objectId(params.id, "Notice"));
    return { ok: true };
  },
});

defineRoute(adminRouter, {
  method: "delete",
  path: "/admin/notifications",
  summary: "Remove all notices",
  tags: ["Admin: notifications"],
  auth: "admin",
  response: Ok,
  handler: async () => {
    await clearAdminNotifications();
    return { ok: true };
  },
});
