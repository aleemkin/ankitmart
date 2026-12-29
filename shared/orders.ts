import { z } from "zod";
import { CartItemInput, MAX_CART_LINES } from "./cart.ts";
import {
  DateOnly,
  Id,
  IsoDateTime,
  LatLng,
  Paise,
  PincodeCode,
  pageOf,
  Quantity,
} from "./common.ts";
import {
  CollectedVia,
  DeliveryType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  RefundStatus,
} from "./order-states.ts";

export const DeliveryChoice = z
  .object({
    type: DeliveryType,
    /** For a slot delivery: which slot, on which day. */
    slotId: Id.optional(),
    date: DateOnly.optional(),
    /** The slot's label the customer saw. The order is refused if it's different by now. */
    slotLabel: z.string().optional(),
  })
  .refine((d) => d.type === "express" || (d.slotId && d.date), {
    message: "Choose a delivery slot",
    path: ["slotId"],
  })
  .meta({ id: "DeliveryChoice" });
export type DeliveryChoice = z.infer<typeof DeliveryChoice>;

export const PlaceOrderBody = z
  .object({
    /** A UUID made when checkout opens. Sending the same one again returns the same order. */
    idempotencyKey: z.uuid(),
    addressId: Id,
    items: z.array(CartItemInput).min(1).max(MAX_CART_LINES),
    delivery: DeliveryChoice,
    paymentMethod: PaymentMethod,
    /** The total the customer saw. The order is refused if the real total is different by now. */
    expectedTotal: Paise.optional(),
  })
  .meta({ id: "PlaceOrderBody" });
export type PlaceOrderBody = z.infer<typeof PlaceOrderBody>;

const OrderItem = z
  .object({
    productId: Id,
    variantId: Id,
    name: z.string(),
    variantLabel: z.string(),
    image: z.url().nullable(),
    price: Paise,
    mrp: Paise,
    qty: Quantity,
  })
  .meta({ id: "OrderItem" });

const OrderAddress = z
  .object({
    name: z.string(),
    phone: z.string(),
    line1: z.string(),
    landmark: z.string().optional(),
    pincode: PincodeCode,
    /** Missing only for orders of a deleted account. */
    location: LatLng.nullable(),
  })
  .meta({ id: "OrderAddress" });

const OrderDelivery = z
  .object({
    type: DeliveryType,
    slot: z.object({ date: DateOnly, label: z.string(), startTime: z.string() }).optional(),
  })
  .meta({ id: "OrderDelivery" });

const OrderAmounts = z
  .object({
    subtotal: Paise,
    deliveryFee: Paise,
    expressFee: Paise,
    total: Paise,
  })
  .meta({ id: "OrderAmounts" });

const Refund = z
  .object({
    status: RefundStatus,
    doneAt: IsoDateTime.optional(),
    note: z.string().optional(),
  })
  .meta({ id: "Refund" });

const OrderPayment = z
  .object({
    method: PaymentMethod,
    status: PaymentStatus,
    utr: z.string().optional(),
    collectedVia: CollectedVia.optional(),
    refund: Refund.optional(),
  })
  .meta({ id: "OrderPayment" });

const StatusChange = z
  .object({
    status: OrderStatus,
    at: IsoDateTime,
    by: z.enum(["customer", "admin"]),
    note: z.string().optional(),
  })
  .meta({ id: "StatusChange" });

export const Order = z
  .object({
    id: Id,
    orderNo: z.string(),
    status: OrderStatus,
    items: z.array(OrderItem),
    address: OrderAddress,
    delivery: OrderDelivery,
    amounts: OrderAmounts,
    payment: OrderPayment,
    statusHistory: z.array(StatusChange),
    cancelReason: z.string().optional(),
    /** True while the customer can still cancel. */
    canCancel: z.boolean(),
    /** For an unpaid UPI order: the link to open in a UPI app, or to show as a QR code. */
    upiLink: z.string().optional(),
    createdAt: IsoDateTime,
  })
  .meta({ id: "Order" });
export type Order = z.infer<typeof Order>;

export const OrderPage = pageOf(Order, "OrderPage");
export type OrderPage = z.infer<typeof OrderPage>;

/** The UPI transaction reference the customer copies from their UPI app. */
export const Utr = z.string().regex(/^\d{12}$/, "The UTR is the 12-digit number in your UPI app");
export type Utr = z.infer<typeof Utr>;

export const SubmitPaymentBody = z.object({ utr: Utr }).meta({ id: "SubmitPaymentBody" });
export type SubmitPaymentBody = z.infer<typeof SubmitPaymentBody>;

export const CancelOrderBody = z
  .object({ reason: z.string().trim().max(200).optional() })
  .meta({ id: "CancelOrderBody" });
export type CancelOrderBody = z.infer<typeof CancelOrderBody>;

export const Tracking = z
  .object({
    /** False when the admin isn't sharing their location right now. */
    sharing: z.boolean(),
    location: LatLng.nullable(),
    updatedAt: IsoDateTime.nullable(),
    destination: LatLng.nullable(),
  })
  .meta({ id: "Tracking" });
export type Tracking = z.infer<typeof Tracking>;
