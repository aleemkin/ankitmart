import { Router } from "express";
import {
  AdminLocationBody,
  AdminNotificationList,
  Customer,
  CustomerPage,
  CustomerQuery,
  FcmTokenBody,
  LocationUpdateResult,
  Ok,
  UpdateCustomerBody,
} from "#shared";
import { ById, defineRoute } from "../../lib/route.ts";
import { listCustomers, setBlocked } from "./customers.service.ts";
import { stopSharingLocation, updateAdminLocation } from "./location.service.ts";
import {
  addPushToken,
  clearAdminNotifications,
  dismissAdminNotification,
  listAdminNotifications,
  toAdminNotification,
} from "./notifications.service.ts";

export const adminRouter = Router();

defineRoute(adminRouter, {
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
    await dismissAdminNotification(params.id);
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

// ── Live location while delivering ───────────────────────────────────────────────────────────

defineRoute(adminRouter, {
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

defineRoute(adminRouter, {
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

// ── Customers ────────────────────────────────────────────────────────────────────────────────

defineRoute(adminRouter, {
  method: "get",
  path: "/admin/customers",
  summary: "Customers, newest first, with their number of orders",
  tags: ["Admin: customers"],
  auth: "admin",
  query: CustomerQuery,
  response: CustomerPage,
  handler: ({ query }) => listCustomers(query),
});

defineRoute(adminRouter, {
  method: "patch",
  path: "/admin/customers/:id",
  summary: "Block or unblock a customer. Blocking logs them out at once",
  tags: ["Admin: customers"],
  auth: "admin",
  params: ById,
  body: UpdateCustomerBody,
  response: Customer,
  handler: ({ params, body }) => setBlocked(params.id, body.isBlocked),
});
