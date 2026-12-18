import { z } from "zod";

export const ORDER_STATUSES = [
  "placed",
  "confirmed",
  "packed",
  "out_for_delivery",
  "delivered",
  "cancelled",
] as const;
export const OrderStatus = z.enum(ORDER_STATUSES).meta({ id: "OrderStatus" });
export type OrderStatus = z.infer<typeof OrderStatus>;

/** An order that is still on its way to the customer: not delivered or cancelled. */
export const OPEN_STATUSES: readonly OrderStatus[] = [
  "placed",
  "confirmed",
  "packed",
  "out_for_delivery",
];

/** Customers can cancel only before the order is packed. */
export const CUSTOMER_CANCELLABLE: readonly OrderStatus[] = ["placed", "confirmed"];

export const PaymentMethod = z.enum(["cod", "upi"]).meta({ id: "PaymentMethod" });
export type PaymentMethod = z.infer<typeof PaymentMethod>;

export const PaymentStatus = z
  .enum(["pending", "submitted", "verified", "rejected", "collected"])
  .meta({ id: "PaymentStatus" });
export type PaymentStatus = z.infer<typeof PaymentStatus>;

/** The customer sent a UTR and the admin hasn't rejected it. */
export const UPI_SENT: readonly PaymentStatus[] = ["submitted", "verified"];

export const CollectedVia = z.enum(["cash", "upi"]).meta({ id: "CollectedVia" });
export type CollectedVia = z.infer<typeof CollectedVia>;

export const DeliveryType = z.enum(["slot", "express"]).meta({ id: "DeliveryType" });
export type DeliveryType = z.infer<typeof DeliveryType>;

export const RefundStatus = z.enum(["pending", "done"]).meta({ id: "RefundStatus" });
export type RefundStatus = z.infer<typeof RefundStatus>;
