import { z } from "zod";

export const PaymentMethod = z.enum(["cod", "upi"]).meta({ id: "PaymentMethod" });
export type PaymentMethod = z.infer<typeof PaymentMethod>;

export const DeliveryType = z.enum(["slot", "express"]).meta({ id: "DeliveryType" });
export type DeliveryType = z.infer<typeof DeliveryType>;
