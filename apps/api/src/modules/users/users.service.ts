import type { Types } from "mongoose";
import type { Me } from "#shared";
import { unauthorized } from "../../lib/errors.ts";
import { iso } from "../../lib/mongo.ts";
import { User, type UserDoc } from "./user.model.ts";

export const toMe = (user: UserDoc): Me => ({
  id: String(user._id),
  phone: user.phone,
  createdAt: iso(user.createdAt),
});

export async function getMe(userId: Types.ObjectId): Promise<UserDoc> {
  const user = await User.findById(userId).lean();
  if (!user) throw unauthorized();
  return user;
}
