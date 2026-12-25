import { Router } from "express";
import { Banner, BannerInput, BannerList } from "#shared";
import { ById, defineRoute } from "../../lib/route.ts";
import {
  createBanner,
  listAllBanners,
  listBanners,
  toBanner,
  updateBanner,
} from "./banners.service.ts";

export const bannersRouter = Router();

defineRoute(bannersRouter, {
  method: "get",
  path: "/banners",
  summary: "Banners to show on the home page now",
  tags: ["Catalog"],
  response: BannerList,
  handler: async () => ({ items: (await listBanners()).map(toBanner) }),
});

// ── Admin ─────────────────────────────────────────────────────────────────────────────────────

defineRoute(bannersRouter, {
  method: "get",
  path: "/admin/banners",
  summary: "All banners, including switched-off and expired ones",
  tags: ["Admin: catalog"],
  auth: "admin",
  response: BannerList,
  handler: async () => ({ items: (await listAllBanners()).map(toBanner) }),
});

defineRoute(bannersRouter, {
  method: "post",
  path: "/admin/banners",
  summary: "Add a banner",
  tags: ["Admin: catalog"],
  auth: "admin",
  body: BannerInput,
  response: Banner,
  status: 201,
  handler: async ({ body }) => toBanner(await createBanner(body)),
});

defineRoute(bannersRouter, {
  method: "put",
  path: "/admin/banners/:id",
  summary: "Save a banner",
  tags: ["Admin: catalog"],
  auth: "admin",
  params: ById,
  body: BannerInput,
  response: Banner,
  handler: async ({ params, body }) => toBanner(await updateBanner(params.id, body)),
});
