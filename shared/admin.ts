import { z } from "zod";
import { DateOnly, Id, IsoDateTime, LatLng, PageQuery, Phone, pageOf } from "./common.ts";
import { CollectedVia, OrderStatus } from "./order-states.ts";
import { Order } from "./orders.ts";

export const AdminOrder = Order.extend({
  customer: z.object({
    /** Null when the customer has deleted their account. */
    id: Id.nullable(),
    name: z.string(),
    phone: z.string(),
    /** Blocked customers can't log in, so they can't send a UTR or cancel. */
    isBlocked: z.boolean(),
  }),
}).meta({ id: "AdminOrder" });
export type AdminOrder = z.infer<typeof AdminOrder>;

export const AdminOrderPage = pageOf(AdminOrder, "AdminOrderPage");
export type AdminOrderPage = z.infer<typeof AdminOrderPage>;

export const AdminOrderList = z
  .object({ items: z.array(AdminOrder) })
  .meta({ id: "AdminOrderList" });
export type AdminOrderList = z.infer<typeof AdminOrderList>;

export const TodaysDeliveries = z
  .object({
    items: z.array(AdminOrder),
    /** How many open orders are due tomorrow. */
    tomorrow: z.number().int(),
  })
  .meta({ id: "TodaysDeliveries" });
export type TodaysDeliveries = z.infer<typeof TodaysDeliveries>;

export const AdminOrderQuery = PageQuery.extend({
  status: OrderStatus.optional(),
  /** Delivery date, in India time. */
  date: DateOnly.optional(),
  /** The day it was delivered, in India time, whatever day it was due. */
  deliveredOn: DateOnly.optional(),
  /** Search by order number, name, phone or UTR. */
  q: z.string().trim().max(60).optional(),
});
export type AdminOrderQuery = z.infer<typeof AdminOrderQuery>;

export const AdminStatusBody = z
  .object({
    status: z.enum(["confirmed", "packed", "out_for_delivery", "cancelled"]),
    /** Required when cancelling. */
    reason: z.string().trim().max(200).optional(),
  })
  .refine((b) => b.status !== "cancelled" || Boolean(b.reason), {
    message: "Give a reason for cancelling",
    path: ["reason"],
  })
  .meta({ id: "AdminStatusBody" });
export type AdminStatusBody = z.infer<typeof AdminStatusBody>;

export const DeliverBody = z
  .object({
    /** How the money was collected at the door. Required unless the customer sent a UTR. */
    collectedVia: CollectedVia.optional(),
  })
  .meta({ id: "DeliverBody" });
export type DeliverBody = z.infer<typeof DeliverBody>;

export const CollectPaymentBody = z
  .object({ collectedVia: CollectedVia })
  .meta({ id: "CollectPaymentBody" });
export type CollectPaymentBody = z.infer<typeof CollectPaymentBody>;

export const RefundDoneBody = z
  .object({ note: z.string().trim().max(200).optional() })
  .meta({ id: "RefundDoneBody" });
export type RefundDoneBody = z.infer<typeof RefundDoneBody>;

export const AdminLocationBody = z
  .object({
    ...LatLng.shape,
    /**
     * Share from this phone even if another one is sharing. Send it only once, after the admin
     * chose "Use this phone instead"; the other phone is then refused and stops.
     */
    takeOver: z.boolean().optional(),
  })
  .meta({ id: "AdminLocationBody" });
export type AdminLocationBody = z.infer<typeof AdminLocationBody>;

export const LocationUpdateResult = z
  .object({
    /** False when no orders are out for delivery, so the app can stop sharing. */
    keepSharing: z.boolean(),
  })
  .meta({ id: "LocationUpdateResult" });
export type LocationUpdateResult = z.infer<typeof LocationUpdateResult>;

export const AdminNotificationType = z
  .enum(["new_order", "utr_submitted", "customer_cancelled"])
  .meta({ id: "AdminNotificationType" });
export type AdminNotificationType = z.infer<typeof AdminNotificationType>;

export const AdminNotification = z
  .object({
    id: Id,
    type: AdminNotificationType,
    orderId: Id,
    orderNo: z.string(),
    message: z.string(),
    createdAt: IsoDateTime,
  })
  .meta({ id: "AdminNotification" });
export type AdminNotification = z.infer<typeof AdminNotification>;

export const AdminNotificationList = z
  .object({ items: z.array(AdminNotification) })
  .meta({ id: "AdminNotificationList" });
export type AdminNotificationList = z.infer<typeof AdminNotificationList>;

export const Customer = z
  .object({
    id: Id,
    name: z.string(),
    phone: Phone,
    isBlocked: z.boolean(),
    orderCount: z.number().int(),
    createdAt: IsoDateTime,
  })
  .meta({ id: "Customer" });
export type Customer = z.infer<typeof Customer>;

export const CustomerPage = pageOf(Customer, "CustomerPage");
export type CustomerPage = z.infer<typeof CustomerPage>;

export const CustomerQuery = PageQuery.extend({
  /** Search by name or phone. */
  q: z.string().trim().max(60).optional(),
});
export type CustomerQuery = z.infer<typeof CustomerQuery>;

export const UpdateCustomerBody = z
  .object({ isBlocked: z.boolean() })
  .meta({ id: "UpdateCustomerBody" });
export type UpdateCustomerBody = z.infer<typeof UpdateCustomerBody>;
