import { Router } from "express";
import { z } from "zod";
import {
  Category,
  CategoryInput,
  CategoryList,
  CreatePincodeBody,
  Id,
  Pincode,
  PincodeCode,
  PincodeList,
  UpdatePincodeBody,
} from "#shared";
import { objectId } from "../../lib/mongo.ts";
import { defineRoute } from "../../lib/route.ts";
import {
  createCategory,
  createPincode,
  listAllCategories,
  listPincodes,
  updateCategory,
  updatePincode,
} from "./catalog.admin.service.ts";
import type { PincodeDoc } from "./catalog.models.ts";
import { toCategory } from "./catalog.service.ts";

export const catalogAdminRouter = Router();

const ById = z.object({ id: Id });
const toPincode = (p: PincodeDoc) => ({
  code: p.code,
  area: p.area,
  isActive: p.isActive,
  pin: p.pin ? { lat: p.pin.lat, lng: p.pin.lng } : null,
});

// ── Pincodes ─────────────────────────────────────────────────────────────────────────────────

defineRoute(catalogAdminRouter, {
  method: "get",
  path: "/admin/pincodes",
  summary: "All pincodes, including switched-off ones",
  tags: ["Admin: catalog"],
  auth: "admin",
  response: PincodeList,
  handler: async () => ({ items: (await listPincodes()).map(toPincode) }),
});

defineRoute(catalogAdminRouter, {
  method: "post",
  path: "/admin/pincodes",
  summary: "Add a pincode",
  tags: ["Admin: catalog"],
  auth: "admin",
  body: CreatePincodeBody,
  response: Pincode,
  status: 201,
  handler: async ({ body }) => toPincode(await createPincode(body)),
});

defineRoute(catalogAdminRouter, {
  method: "patch",
  path: "/admin/pincodes/:code",
  summary: "Rename a pincode's area, switch it on or off, or pin it on the map",
  tags: ["Admin: catalog"],
  auth: "admin",
  params: z.object({ code: PincodeCode }),
  body: UpdatePincodeBody,
  response: Pincode,
  handler: async ({ params, body }) => toPincode(await updatePincode(params.code, body)),
});

// ── Categories ───────────────────────────────────────────────────────────────────────────────

defineRoute(catalogAdminRouter, {
  method: "get",
  path: "/admin/categories",
  summary: "All categories, including switched-off ones",
  tags: ["Admin: catalog"],
  auth: "admin",
  response: CategoryList,
  handler: async () => ({ items: (await listAllCategories()).map(toCategory) }),
});

defineRoute(catalogAdminRouter, {
  method: "post",
  path: "/admin/categories",
  summary: "Add a category",
  tags: ["Admin: catalog"],
  auth: "admin",
  body: CategoryInput,
  response: Category,
  status: 201,
  handler: async ({ body }) => toCategory(await createCategory(body)),
});

defineRoute(catalogAdminRouter, {
  method: "put",
  path: "/admin/categories/:id",
  summary: "Save a category",
  tags: ["Admin: catalog"],
  auth: "admin",
  params: ById,
  body: CategoryInput,
  response: Category,
  handler: async ({ params, body }) =>
    toCategory(await updateCategory(objectId(params.id, "Category"), body)),
});
