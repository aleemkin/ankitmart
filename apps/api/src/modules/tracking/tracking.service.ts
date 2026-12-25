import type { Types } from "mongoose";
import type { AdminLocationBody, Tracking } from "#shared";
import { notFound, refused } from "../../lib/errors.ts";
import { isDuplicateKey, iso } from "../../lib/mongo.ts";
import { Order } from "../orders/order.model.ts";
import { fromGeoPoint } from "../users/address.model.ts";
import { AdminLocation } from "./location.model.ts";

/** A position older than this isn't shown: the admin's phone has probably stopped sending. */
const STALE_AFTER_MS = 5 * 60 * 1000;

/**
 * Saves the admin's position. Says whether to keep sharing: only while orders are on the way.
 * Only one phone shares at a time. Another one is refused, unless it takes over, or the sharing
 * phone has stopped or gone silent.
 */
export async function updateAdminLocation(
  sessionId: Types.ObjectId,
  { lat, lng, takeOver }: AdminLocationBody,
): Promise<boolean> {
  const keepSharing = Boolean(await Order.exists({ status: "out_for_delivery" }));
  const free = [
    { sessionId },
    { isSharing: false },
    { updatedAt: { $lte: new Date(Date.now() - STALE_AFTER_MS) } },
  ];
  try {
    await AdminLocation.updateOne(
      { key: "main", ...(!takeOver && { $or: free }) },
      { $set: { sessionId, lat, lng, isSharing: keepSharing } },
      { upsert: true },
    );
  } catch (err) {
    // The position exists but another phone holds it, so the upsert tried to add a second one.
    if (!isDuplicateKey(err)) throw err;
    throw refused("SHARING_ELSEWHERE", "Another phone is already sharing the delivery location.");
  }
  return keepSharing;
}

/** Stops sharing. Does nothing if another phone is the one sharing. */
export async function stopSharingLocation(sessionId: Types.ObjectId): Promise<void> {
  await AdminLocation.updateOne({ key: "main", sessionId }, { $set: { isSharing: false } });
}

/** Where the admin is, for a customer whose order is out for delivery. */
export async function trackOrder(
  userId: Types.ObjectId,
  orderId: Types.ObjectId,
): Promise<Tracking> {
  const order = await Order.findOne({ _id: orderId, userId }, { status: 1, address: 1 }).lean();
  if (!order) throw notFound("Order");
  if (order.status !== "out_for_delivery") {
    throw refused("INVALID_STATE", "You can track your order once it's out for delivery");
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
