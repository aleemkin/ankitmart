import type { QueryFilter, Types } from "mongoose";
import type { Customer, CustomerQuery } from "#shared";
import { notFound } from "../../lib/errors.ts";
import { escapeRegex, iso, phoneDigits } from "../../lib/mongo.ts";
import { findPage, type Paged } from "../../lib/pagination.ts";
import { Session } from "../auth/session.model.ts";
import { Order } from "../orders/order.model.ts";
import { User, type UserDoc } from "../users/user.model.ts";

/** Finds customers by part of their name or phone. */
export function matchesPerson(q: string): QueryFilter<UserDoc>[] {
  const digits = phoneDigits(q);
  return [
    { name: { $regex: escapeRegex(q), $options: "i" } },
    ...(digits ? [{ phone: { $regex: digits } }] : []),
  ];
}

/** Customers, newest first, with how many orders each has placed. */
export async function listCustomers(query: CustomerQuery): Promise<Paged<Customer>> {
  const filter: QueryFilter<UserDoc> = {};
  if (query.q) {
    filter.$or = matchesPerson(query.q);
  }
  const page = await findPage<UserDoc>(User.find(filter).sort({ createdAt: -1 }), query.page);

  const counts = await Order.aggregate<{ _id: Types.ObjectId; count: number }>([
    { $match: { userId: { $in: page.items.map((u) => u._id) } } },
    { $group: { _id: "$userId", count: { $sum: 1 } } },
  ]);
  const countOf = new Map(counts.map((c) => [String(c._id), c.count]));

  return {
    ...page,
    items: page.items.map((u) => toCustomer(u, countOf.get(String(u._id)) ?? 0)),
  };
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
