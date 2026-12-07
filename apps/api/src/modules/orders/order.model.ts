import { model, Schema, type Types } from "mongoose";
import type { DeliveryType, PaymentMethod } from "#shared";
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

export interface OrderDoc {
  _id: Types.ObjectId;
  orderNo: string;
  idempotencyKey: string;
  userId: Types.ObjectId;
  items: OrderItemDoc[];
  /** Copied from the customer's address when ordered. */
  address: {
    name: string;
    phone: string;
    line1: string;
    landmark?: string;
    pincode: string;
    location: GeoPoint;
  };
  pincode: string;
  delivery: {
    type: DeliveryType;
    slot?: { date: string; label: string; startTime: string };
  };
  amounts: { subtotal: number; deliveryFee: number; expressFee: number; total: number };
  payment: { method: PaymentMethod };
  createdAt: Date;
  updatedAt: Date;
}

const money = { type: Number, required: true, min: 0 };

const orderSchema = new Schema<OrderDoc>(
  {
    orderNo: { type: String, required: true, unique: true },
    idempotencyKey: { type: String, required: true, unique: true },
    userId: { type: Schema.Types.ObjectId, required: true },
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
      phone: { type: String, required: true },
      line1: { type: String, required: true },
      landmark: { type: String },
      pincode: { type: String, required: true },
      location: { type: geoPointSchema, required: true },
    },
    pincode: { type: String, required: true },
    delivery: {
      type: { type: String, enum: ["slot", "express"], required: true },
      slot: {
        type: new Schema({ date: String, label: String, startTime: String }, { _id: false }),
        default: undefined,
      },
    },
    amounts: { subtotal: money, deliveryFee: money, expressFee: money, total: money },
    payment: { method: { type: String, enum: ["cod", "upi"], required: true } },
  },
  { timestamps: true },
);

orderSchema.index({ userId: 1, createdAt: -1 });

export const Order = model<OrderDoc>("Order", orderSchema);
