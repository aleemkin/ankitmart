import type { Types } from "mongoose";
import type { ErrorCode } from "#shared";
import { AppError, notFound } from "../../lib/errors.ts";
import { type Paged, paged, pageWindow } from "../../lib/pagination.ts";
import { Order, type OrderDoc } from "./order.model.ts";

/** A business rule refused the request. The message is shown to the customer as is. */
export const refused = (code: ErrorCode, message: string) => new AppError(409, code, message);

export async function listMyOrders(userId: Types.ObjectId, page: number): Promise<Paged<OrderDoc>> {
  const { skip, limit } = pageWindow(page);
  const [items, total] = await Promise.all([
    Order.find({ userId }).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Order.countDocuments({ userId }),
  ]);
  return paged(items, page, total);
}

export async function getMyOrder(
  userId: Types.ObjectId,
  orderId: Types.ObjectId,
): Promise<OrderDoc> {
  const order = await Order.findOne({ _id: orderId, userId }).lean();
  if (!order) throw notFound("Order");
  return order;
}
