import { model, Schema, type Types } from "mongoose";
import type {
  CollectedVia,
  DeliveryType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from "#shared";
import { type GeoPoint, geoPointSchema } from "../users/address.model.ts";

export interface OrderItemDoc {
  productId: Types.ObjectId;
  variantId: Types.ObjectId;
  /** Copied when ordered, so later product edits never change past orders. */
  name: string;
  variantLabel: string;
  imageId: string | null;
  price: number;
  mrp: number;
  qty: number;
}

export interface StatusChangeDoc {
  status: OrderStatus;
  at: Date;
  by: "customer" | "admin" | "system";
  note?: string;
}

export interface OrderDoc {
  _id: Types.ObjectId;
  orderNo: string;
  idempotencyKey: string;
  /** Null after the customer deletes their account. */
  userId: Types.ObjectId | null;
  items: OrderItemDoc[];
  /** Copied from the customer's address when ordered. */
  address: {
    name: string;
    phone: string;
    line1: string;
    landmark?: string;
    pincode: string;
    location: GeoPoint | null;
  };
  pincode: string;
  /** India date the order is due: the slot's date, or the day an Express order was placed. */
  deliveryDate: string;
  delivery: {
    type: DeliveryType;
    slot?: { date: string; label: string; startTime: string };
  };
  amounts: { subtotal: number; deliveryFee: number; expressFee: number; total: number };
  payment: {
    method: PaymentMethod;
    status: PaymentStatus;
    utr?: string;
    collectedVia?: CollectedVia;
    refund?: { status: "pending" | "done"; doneAt?: Date; note?: string };
  };
  status: OrderStatus;
  statusHistory: StatusChangeDoc[];
  cancelReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const money = { type: Number, required: true, min: 0 };

const orderSchema = new Schema<OrderDoc>(
  {
    orderNo: { type: String, required: true, unique: true },
    idempotencyKey: { type: String, required: true, unique: true },
    userId: { type: Schema.Types.ObjectId, default: null },
    items: [
      {
        _id: false,
        productId: { type: Schema.Types.ObjectId, required: true },
        variantId: { type: Schema.Types.ObjectId, required: true },
        name: { type: String, required: true },
        variantLabel: { type: String, required: true },
        imageId: { type: String, default: null },
        price: money,
        mrp: money,
        qty: { type: Number, required: true, min: 1 },
      },
    ],
    address: {
      name: { type: String, required: true },
      phone: { type: String, default: "" },
      line1: { type: String, default: "" },
      landmark: { type: String },
      pincode: { type: String, required: true },
      location: { type: geoPointSchema, default: null },
    },
    pincode: { type: String, required: true },
    deliveryDate: { type: String, required: true },
    delivery: {
      type: { type: String, enum: ["slot", "express"], required: true },
      slot: {
        type: new Schema({ date: String, label: String, startTime: String }, { _id: false }),
        default: undefined,
      },
    },
    amounts: { subtotal: money, deliveryFee: money, expressFee: money, total: money },
    payment: {
      method: { type: String, enum: ["cod", "upi"], required: true },
      status: {
        type: String,
        enum: ["pending", "submitted", "verified", "rejected", "collected"],
        required: true,
      },
      utr: { type: String },
      collectedVia: { type: String, enum: ["cash", "upi"] },
      refund: {
        type: new Schema(
          { status: { type: String, enum: ["pending", "done"] }, doneAt: Date, note: String },
          { _id: false },
        ),
        default: undefined,
      },
    },
    status: {
      type: String,
      enum: ["placed", "confirmed", "packed", "out_for_delivery", "delivered", "cancelled"],
      required: true,
    },
    statusHistory: [
      {
        _id: false,
        status: { type: String, required: true },
        at: { type: Date, required: true },
        by: { type: String, enum: ["customer", "admin", "system"], required: true },
        note: { type: String },
      },
    ],
    cancelReason: { type: String },
  },
  { timestamps: true },
);

// One UTR can only ever pay for one order.
orderSchema.index(
  { "payment.utr": 1 },
  { unique: true, partialFilterExpression: { "payment.utr": { $type: "string" } } },
);
orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ status: 1, deliveryDate: 1 });
orderSchema.index({ "payment.refund.status": 1 });

export const Order = model<OrderDoc>("Order", orderSchema);
