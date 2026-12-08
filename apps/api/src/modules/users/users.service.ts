import type { Types } from "mongoose";
import type { Address as AddressDto, AddressInput, Me } from "#shared";
import { notFound, unauthorized } from "../../lib/errors.ts";
import { inTransaction, iso } from "../../lib/mongo.ts";
import { addPushToken } from "../admin/notifications.service.ts";
import { Address, type AddressDoc, fromGeoPoint, toGeoPoint } from "./address.model.ts";
import { User, type UserDoc } from "./user.model.ts";

export const toMe = (user: UserDoc): Me => ({
  id: String(user._id),
  phone: user.phone,
  name: user.name,
  createdAt: iso(user.createdAt),
});

export async function getMe(userId: Types.ObjectId): Promise<UserDoc> {
  const user = await User.findById(userId).lean();
  if (!user) throw unauthorized();
  return user;
}

export async function updateName(userId: Types.ObjectId, name: string): Promise<UserDoc> {
  const user = await User.findByIdAndUpdate(
    userId,
    { $set: { name } },
    { returnDocument: "after", lean: true },
  );
  if (!user) throw unauthorized();
  return user;
}

/**
 * Saves the push token of the phone the customer is using. A token belongs to one app install,
 * so it is first taken away from any other account that logged in on the same phone before.
 */
export async function savePushToken(userId: Types.ObjectId, token: string): Promise<void> {
  await User.updateMany(
    { _id: { $ne: userId }, fcmTokens: token },
    { $pull: { fcmTokens: token } },
  );
  await addPushToken("user", userId, token);
}

// ── Addresses ────────────────────────────────────────────────────────────────────────────────

export const toAddress = (a: AddressDoc): AddressDto => ({
  id: String(a._id),
  label: a.label,
  name: a.name,
  phone: a.phone,
  line1: a.line1,
  ...(a.landmark && { landmark: a.landmark }),
  pincode: a.pincode,
  location: fromGeoPoint(a.location),
  isDefault: a.isDefault,
});

export async function listAddresses(userId: Types.ObjectId): Promise<AddressDoc[]> {
  return Address.find({ userId }).sort({ isDefault: -1, updatedAt: -1 }).lean();
}

export async function createAddress(
  userId: Types.ObjectId,
  input: AddressInput,
): Promise<AddressDoc> {
  return inTransaction(async (session) => {
    const isFirst = !(await Address.exists({ userId }).session(session));
    const makeDefault = isFirst || input.isDefault === true;
    if (makeDefault) {
      await Address.updateMany({ userId }, { $set: { isDefault: false } }, { session });
    }
    const [address] = await Address.create(
      [{ ...input, userId, location: toGeoPoint(input.location), isDefault: makeDefault }],
      { session },
    );
    if (!address) throw new Error("Address wasn't created");
    return address.toObject();
  });
}

/** Choosing an address as the default unsets the others. The default changes only that way. */
export async function updateAddress(
  userId: Types.ObjectId,
  addressId: Types.ObjectId,
  input: Partial<AddressInput>,
): Promise<AddressDoc> {
  return inTransaction(async (session) => {
    const { isDefault, location, ...fields } = input;
    if (isDefault) {
      await Address.updateMany({ userId }, { $set: { isDefault: false } }, { session });
    }
    const address = await Address.findOneAndUpdate(
      { _id: addressId, userId },
      {
        $set: {
          ...fields,
          ...(location && { location: toGeoPoint(location) }),
          ...(isDefault && { isDefault: true }),
        },
      },
      { returnDocument: "after", lean: true, session },
    );
    if (!address) throw notFound("Address");
    return address;
  });
}

export async function deleteAddress(
  userId: Types.ObjectId,
  addressId: Types.ObjectId,
): Promise<void> {
  await inTransaction(async (session) => {
    const removed = await Address.findOneAndDelete({ _id: addressId, userId }, { session }).lean();
    if (!removed) throw notFound("Address");
    if (removed.isDefault) {
      // Keep one default: the most recently used of the remaining addresses.
      const next = await Address.findOne({ userId }).sort({ updatedAt: -1 }).session(session);
      if (next)
        await Address.updateOne({ _id: next._id }, { $set: { isDefault: true } }, { session });
    }
  });
}
