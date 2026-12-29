import { Router } from "express";
import { z } from "zod";
import { AdminNotificationList, FcmTokenBody, Ok } from "#shared";
import { ById, defineRoute, IdParam } from "../../lib/route.ts";
import {
  addPushToken,
  clearAdminNotifications,
  dismissAdminNotification,
  listAdminNotifications,
  toAdminNotification,
} from "./notifications.service.ts";

export const notificationsRouter = Router();

defineRoute(notificationsRouter, {
  method: "post",
  path: "/admin/fcm-token",
  summary: "Save this phone's push token (Android app in admin mode)",
  tags: ["Admin: notifications"],
  auth: "admin",
  body: FcmTokenBody,
  response: Ok,
  handler: async ({ auth, body }) => {
    await addPushToken("admin", auth.adminId, body.token);
    return { ok: true };
  },
});

// ── Notices in the website admin panel ───────────────────────────────────────────────────────

defineRoute(notificationsRouter, {
  method: "get",
  path: "/admin/notifications",
  summary: "Notices about new orders, UPI payments and cancellations, newest first",
  tags: ["Admin: notifications"],
  auth: "admin",
  response: AdminNotificationList,
  handler: async () => ({ items: (await listAdminNotifications()).map(toAdminNotification) }),
});

defineRoute(notificationsRouter, {
  method: "delete",
  path: "/admin/notifications/:id",
  summary: "Dismiss one notice",
  tags: ["Admin: notifications"],
  auth: "admin",
  params: ById,
  response: Ok,
  handler: async ({ params }) => {
    await dismissAdminNotification(params.id);
    return { ok: true };
  },
});

defineRoute(notificationsRouter, {
  method: "delete",
  path: "/admin/notifications",
  summary: "Remove all notices, or only those up to the newest one the admin saw",
  tags: ["Admin: notifications"],
  auth: "admin",
  query: z.object({ upTo: IdParam.optional() }),
  response: Ok,
  handler: async ({ query }) => {
    await clearAdminNotifications(query.upTo);
    return { ok: true };
  },
});
