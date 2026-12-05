import { Router } from "express";
import { Settings, UpdateSettingsBody } from "#shared";
import { defineRoute } from "../../lib/route.ts";
import { getSettings, updateSettings } from "./settings.service.ts";

export const settingsRouter = Router();

defineRoute(settingsRouter, {
  method: "get",
  path: "/settings/public",
  summary: "Fees, minimum order, payment methods and whether the shop is open",
  tags: ["Catalog"],
  response: Settings,
  handler: () => getSettings(),
});

defineRoute(settingsRouter, {
  method: "get",
  path: "/admin/settings",
  summary: "The shop's settings",
  tags: ["Admin: settings"],
  auth: "admin",
  response: Settings,
  handler: () => getSettings(),
});

defineRoute(settingsRouter, {
  method: "patch",
  path: "/admin/settings",
  summary: "Change some of the shop's settings",
  tags: ["Admin: settings"],
  auth: "admin",
  body: UpdateSettingsBody,
  response: Settings,
  handler: ({ body }) => updateSettings(body),
});
