import { Router } from "express";
import { z } from "zod";
import { PincodeCheck, PincodeCode, ServedAreaList } from "#shared";
import { defineRoute } from "../../lib/route.ts";
import { checkPincode, servedAreas } from "./catalog.service.ts";

/** What anyone can see, logged in or not. */
export const catalogRouter = Router();

defineRoute(catalogRouter, {
  method: "get",
  path: "/pincodes",
  summary: "The areas the shop delivers to, for picking a delivery location",
  tags: ["Catalog"],
  response: ServedAreaList,
  handler: () => servedAreas(),
});

defineRoute(catalogRouter, {
  method: "get",
  path: "/pincodes/check/:code",
  summary: "Whether the shop delivers to a pincode",
  tags: ["Catalog"],
  params: z.object({ code: PincodeCode }),
  response: PincodeCheck,
  handler: ({ params }) => checkPincode(params.code),
});
