import { Router } from "express";
import { z } from "zod";
import {
  CreatePincodeBody,
  Pincode,
  PincodeCheck,
  PincodeCode,
  PincodeList,
  ServedAreaList,
  UpdatePincodeBody,
} from "#shared";
import { defineRoute } from "../../lib/route.ts";
import type { PincodeDoc } from "./pincode.model.ts";
import {
  checkPincode,
  createPincode,
  listPincodes,
  servedAreas,
  updatePincode,
} from "./pincodes.service.ts";

export const pincodesRouter = Router();

const toPincode = (p: PincodeDoc) => ({ ...p, pin: p.pin ?? null });

defineRoute(pincodesRouter, {
  method: "get",
  path: "/pincodes",
  summary: "The areas the shop delivers to, for picking a delivery location",
  tags: ["Catalog"],
  response: ServedAreaList,
  handler: () => servedAreas(),
});

defineRoute(pincodesRouter, {
  method: "get",
  path: "/pincodes/check/:code",
  summary: "Whether the shop delivers to a pincode",
  tags: ["Catalog"],
  params: z.object({ code: PincodeCode }),
  response: PincodeCheck,
  handler: ({ params }) => checkPincode(params.code),
});

// ── Admin ─────────────────────────────────────────────────────────────────────────────────────

defineRoute(pincodesRouter, {
  method: "get",
  path: "/admin/pincodes",
  summary: "All pincodes, including switched-off ones",
  tags: ["Admin: catalog"],
  auth: "admin",
  response: PincodeList,
  handler: async () => ({ items: (await listPincodes()).map(toPincode) }),
});

defineRoute(pincodesRouter, {
  method: "post",
  path: "/admin/pincodes",
  summary: "Add a pincode, optionally to every product",
  tags: ["Admin: catalog"],
  auth: "admin",
  body: CreatePincodeBody,
  response: Pincode,
  status: 201,
  handler: async ({ body }) => toPincode(await createPincode(body)),
});

defineRoute(pincodesRouter, {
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
