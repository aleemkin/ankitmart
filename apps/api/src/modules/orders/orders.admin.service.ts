import type { QueryFilter, Types } from "mongoose";
import type { AdminStatusBody, CollectedVia, OrderStatus } from "#shared";
import { AppError, notFound } from "../../lib/errors.ts";
import { type Paged, paged, pageWindow } from "../../lib/pagination.ts";
import { istDate } from "../../lib/time.ts";
import { Order, type OrderDoc } from "./order.model.ts";
import { cancelOrder } from "./orders.service.ts";

const invalid = (message: string) => new AppError(409, "INVALID_STATE", message);
const OPEN: OrderStatus[] = ["placed", "confirmed", "packed", "out_for_delivery"];

export async function getOrder(id: Types.ObjectId): Promise<OrderDoc> {
  const order = await Order.findById(id).lean();
  if (!order) throw notFound("Order");
  return order;
}

export async function listOrders(query: {
  page: number;
  status?: OrderStatus | undefined;
  date?: string | undefined;
}): Promise<Paged<OrderDoc>> {
  const filter: QueryFilter<OrderDoc> = {};
  if (query.status) filter.status = query.status;
  if (query.date) filter.deliveryDate = query.date;
  const { skip, limit } = pageWindow(query.page);
  const [items, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Order.countDocuments(filter),
  ]);
  return paged(items, query.page, total);
}

/**
 * What to deliver today: open orders due today, and any left over from earlier days.
 * Express orders come first, then the rest by slot time.
 */
export async function todaysDeliveries(): Promise<OrderDoc[]> {
  const orders = await Order.find({ status: { $in: OPEN }, deliveryDate: { $lte: istDate() } })
    .sort({ createdAt: 1 })
    .limit(500)
    .lean();
  const rank = (o: OrderDoc) =>
    o.delivery.type === "express" ? "" : `${o.deliveryDate} ${o.delivery.slot?.startTime ?? ""}`;
  return orders.sort((a, b) => rank(a).localeCompare(rank(b)));
}

// Each status can be reached only from the ones before it, so an order never goes backwards.
const REACHABLE_FROM: Record<"confirmed" | "packed" | "out_for_delivery", OrderStatus[]> = {
  confirmed: ["placed"],
  packed: ["placed", "confirmed"],
  out_for_delivery: ["placed", "confirmed", "packed"],
};

export async function changeStatus(id: Types.ObjectId, body: AdminStatusBody): Promise<OrderDoc> {
  if (body.status === "cancelled") return cancelOrder({ _id: id }, "admin", body.reason);

  const next = body.status;
  const order = await Order.findOneAndUpdate(
    { _id: id, status: { $in: REACHABLE_FROM[next] } },
    {
      $set: { status: next },
      $push: { statusHistory: { status: next, at: new Date(), by: "admin" } },
    },
    { returnDocument: "after", lean: true },
  );
  if (!order) {
    const current = await getOrder(id);
    throw invalid(
      current.status === next
        ? "The order already has this status."
        : `The order is ${current.status.replaceAll("_", " ")}, so it can't go back to ${next.replaceAll("_", " ")}.`,
    );
  }
  return order;
}

/** Marks the order delivered, with how the money was collected at the door. */
export async function markDelivered(
  id: Types.ObjectId,
  collectedVia: CollectedVia,
): Promise<OrderDoc> {
  const current = await getOrder(id);
  const order = await Order.findOneAndUpdate(
    { _id: id, status: { $in: OPEN } },
    {
      $set: {
        status: "delivered",
        "payment.status": "collected",
        "payment.collectedVia": collectedVia,
      },
      $push: { statusHistory: { status: "delivered", at: new Date(), by: "admin" } },
    },
    { returnDocument: "after", lean: true },
  );
  if (!order) throw invalid(`The order is already ${current.status}.`);
  return order;
}
