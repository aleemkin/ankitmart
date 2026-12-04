import { Router } from "express";
import { z } from "zod";
import { CreatePincodeBody, Pincode, PincodeCode, PincodeList, UpdatePincodeBody } from "#shared";
import { defineRoute } from "../../lib/route.ts";
import { createPincode, listPincodes, updatePincode } from "./catalog.admin.service.ts";
import type { PincodeDoc } from "./catalog.models.ts";

export const catalogAdminRouter = Router();

const toPincode = (p: PincodeDoc) => ({
  code: p.code,
  area: p.area,
  isActive: p.isActive,
  pin: p.pin ? { lat: p.pin.lat, lng: p.pin.lng } : null,
});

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
