import { z } from "zod";

export const DeliveryType = z.enum(["slot", "express"]).meta({ id: "DeliveryType" });
export type DeliveryType = z.infer<typeof DeliveryType>;
