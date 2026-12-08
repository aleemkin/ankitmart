import type { Types } from "mongoose";
import type { LatLng, Tracking } from "#shared";
import { AppError, notFound } from "../../lib/errors.ts";
import { iso } from "../../lib/mongo.ts";
import { Order } from "../orders/order.model.ts";
import { fromGeoPoint } from "../users/address.model.ts";
import { AdminLocation } from "./admin.models.ts";

/** A position older than this isn't shown: the admin's phone has probably stopped sending. */
const STALE_AFTER_MS = 5 * 60 * 1000;

/** Saves the admin's position. Says whether to keep sharing: only while orders are on the way. */
export async function updateAdminLocation(position: LatLng): Promise<boolean> {
  await AdminLocation.updateOne(
    { key: "main" },
    { $set: { lat: position.lat, lng: position.lng, isSharing: true } },
    { upsert: true },
  );
  return Boolean(await Order.exists({ status: "out_for_delivery" }));
}

export async function stopSharingLocation(): Promise<void> {
  await AdminLocation.updateOne({ key: "main" }, { $set: { isSharing: false } });
}

/** Where the admin is, for a customer whose order is out for delivery. */
export async function trackOrder(
  userId: Types.ObjectId,
  orderId: Types.ObjectId,
): Promise<Tracking> {
  const order = await Order.findOne({ _id: orderId, userId }, { status: 1, address: 1 }).lean();
  if (!order) throw notFound("Order");
  if (order.status !== "out_for_delivery") {
    throw new AppError(409, "INVALID_STATE", "You can track your order once it's out for delivery");
  }

  const destination = order.address.location ? fromGeoPoint(order.address.location) : null;
  const admin = await AdminLocation.findOne({ key: "main" }).lean();
  const fresh = admin?.isSharing && Date.now() - admin.updatedAt.getTime() < STALE_AFTER_MS;
  if (!admin || !fresh) return { sharing: false, location: null, updatedAt: null, destination };

  return {
    sharing: true,
    location: { lat: admin.lat, lng: admin.lng },
    updatedAt: iso(admin.updatedAt),
    destination,
  };
}
