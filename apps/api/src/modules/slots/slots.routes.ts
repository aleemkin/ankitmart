import { Router } from "express";
import { DeliveryOptions, Slot, SlotInput, SlotList } from "#shared";
import { ById, defineRoute } from "../../lib/route.ts";
import { createSlot, deliveryOptions, listAllSlots, toSlot, updateSlot } from "./slots.service.ts";

export const slotsRouter = Router();

defineRoute(slotsRouter, {
  method: "get",
  path: "/slots",
  summary: "Delivery slots that can be chosen now, and whether Express is on",
  tags: ["Catalog"],
  response: DeliveryOptions,
  handler: () => deliveryOptions(),
});

// ── Admin ─────────────────────────────────────────────────────────────────────────────────────

defineRoute(slotsRouter, {
  method: "get",
  path: "/admin/slots",
  summary: "All delivery slots, including switched-off ones",
  tags: ["Admin: catalog"],
  auth: "admin",
  response: SlotList,
  handler: async () => ({ items: (await listAllSlots()).map(toSlot) }),
});

defineRoute(slotsRouter, {
  method: "post",
  path: "/admin/slots",
  summary: "Add a delivery slot",
  tags: ["Admin: catalog"],
  auth: "admin",
  body: SlotInput,
  response: Slot,
  status: 201,
  handler: async ({ body }) => toSlot(await createSlot(body)),
});

defineRoute(slotsRouter, {
  method: "put",
  path: "/admin/slots/:id",
  summary: "Save a delivery slot",
  tags: ["Admin: catalog"],
  auth: "admin",
  params: ById,
  body: SlotInput,
  response: Slot,
  handler: async ({ params, body }) => toSlot(await updateSlot(params.id, body)),
});
