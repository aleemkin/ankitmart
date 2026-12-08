import type { QueryFilter, Types } from "mongoose";
import type { Customer } from "#shared";
import { notFound } from "../../lib/errors.ts";
import { escapeRegex, iso } from "../../lib/mongo.ts";
import { type Paged, paged, pageWindow } from "../../lib/pagination.ts";
import { Session } from "../auth/session.model.ts";
import { Order } from "../orders/order.model.ts";
import { User, type UserDoc } from "../users/user.model.ts";

/** Customers, newest first, with how many orders each has placed. */
export async function listCustomers(query: {
  page: number;
  q?: string | undefined;
}): Promise<Paged<Customer>> {
  const filter: QueryFilter<UserDoc> = {};
  if (query.q) {
    const text = escapeRegex(query.q);
    filter.$or = [
      { name: { $regex: text, $options: "i" } },
      { phone: { $regex: escapeRegex(query.q.replace(/\s+/g, "")) } },
    ];
  }
  const { skip, limit } = pageWindow(query.page);
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  const counts = await Order.aggregate<{ _id: Types.ObjectId; count: number }>([
    { $match: { userId: { $in: users.map((u) => u._id) } } },
    { $group: { _id: "$userId", count: { $sum: 1 } } },
  ]);
  const countOf = new Map(counts.map((c) => [String(c._id), c.count]));

  return paged(
    users.map((u) => toCustomer(u, countOf.get(String(u._id)) ?? 0)),
    query.page,
    total,
  );
}

/** Blocking logs the customer out everywhere at once; they can't log in again until unblocked. */
export async function setBlocked(id: Types.ObjectId, isBlocked: boolean): Promise<Customer> {
  const user = await User.findByIdAndUpdate(
    id,
    { $set: { isBlocked } },
    { returnDocument: "after", lean: true },
  );
  if (!user) throw notFound("Customer");
  if (isBlocked) await Session.deleteMany({ ownerId: id, ownerType: "user" });
  return toCustomer(user, await Order.countDocuments({ userId: id }));
}

const toCustomer = (u: UserDoc, orderCount: number): Customer => ({
  id: String(u._id),
  name: u.name,
  phone: u.phone,
  isBlocked: u.isBlocked,
  orderCount,
  createdAt: iso(u.createdAt),
});
