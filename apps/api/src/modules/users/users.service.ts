import type { ClientSession, Types } from "mongoose";
import {
  type AccountDeletionStatus,
  type Address as AddressDto,
  type AddressInput,
  type LatLng,
  type Me,
  OPEN_STATUSES,
} from "#shared";
import { invalidField, notFound, refused, unauthorized } from "../../lib/errors.ts";
import { deleteFirebaseUser } from "../../lib/firebase.ts";
import { inTransaction, iso } from "../../lib/mongo.ts";
import { Session } from "../auth/session.model.ts";
import { addPushToken } from "../notifications/notifications.service.ts";
import { Order } from "../orders/order.model.ts";
import { pinTooFar } from "../pincodes/pincodes.service.ts";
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
  landmark: a.landmark || undefined,
  pincode: a.pincode,
  location: fromGeoPoint(a.location),
  isDefault: a.isDefault,
});

export async function listAddresses(userId: Types.ObjectId): Promise<AddressDoc[]> {
  return Address.find({ userId }).sort({ isDefault: -1, updatedAt: -1 }).lean();
}

/** The map pin and the pincode have to be about the same place, or the order goes to the wrong one. */
async function assertPinMatches(pincode: string, pin: LatLng): Promise<void> {
  const distance = await pinTooFar(pincode, pin);
  if (distance) {
    throw invalidField(
      "location",
      `The pin is ${distance}. Move the map to your door, or correct the pincode. If your pin is right, please contact the shop.`,
    );
  }
}

/** More than anyone needs. Without a limit, one person could fill the database. */
const MAX_ADDRESSES = 20;

export async function createAddress(
  userId: Types.ObjectId,
  input: AddressInput,
): Promise<AddressDoc> {
  await assertPinMatches(input.pincode, input.location);
  return inTransaction(async (session) => {
    const count = await Address.countDocuments({ userId }).session(session);
    if (count >= MAX_ADDRESSES) {
      throw refused("CONFLICT", `You can save up to ${MAX_ADDRESSES} addresses. Delete one first.`);
    }
    const makeDefault = count === 0 || input.isDefault === true;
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
    if (location || fields.pincode) {
      const saved = await Address.findOne({ _id: addressId, userId }).session(session).lean();
      if (!saved) throw notFound("Address");
      await assertPinMatches(
        fields.pincode ?? saved.pincode,
        location ?? fromGeoPoint(saved.location),
      );
    }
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

// ── Account deletion ─────────────────────────────────────────────────────────────────────────

export async function deletionStatus(
  userId: Types.ObjectId,
  session: ClientSession | null = null,
): Promise<AccountDeletionStatus> {
  const inProgress = await Order.exists({ userId, status: { $in: OPEN_STATUSES } }).session(
    session,
  );
  if (inProgress) {
    return {
      allowed: false,
      reason:
        "You have an order in progress. You can delete your account once it's delivered or cancelled.",
    };
  }
  const refundPending = await Order.exists({
    userId,
    "payment.refund.status": "pending",
  }).session(session);
  if (refundPending) {
    return {
      allowed: false,
      reason:
        "A refund is still open on one of your orders. You can delete your account once it's settled.",
    };
  }
  // Once the account is gone, nobody could be called about money that never came.
  const paymentUnchecked = await Order.exists({
    userId,
    status: "delivered",
    "payment.status": "submitted",
  }).session(session);
  if (paymentUnchecked) {
    return {
      allowed: false,
      reason:
        "The shop is still checking your UPI payment for an order. You can delete your account once that's done.",
    };
  }
  return { allowed: true };
}

/**
 * Deletes the customer's account. Past orders stay for the shop's records, without the
 * customer's name, phone or address, and without anything they typed when cancelling.
 */
export async function deleteAccount(userId: Types.ObjectId): Promise<void> {
  const user = await getMe(userId);
  const checkAllowed = async (session?: ClientSession) => {
    const status = await deletionStatus(userId, session);
    if (!status.allowed) throw refused("ACCOUNT_DELETION_BLOCKED", status.reason ?? "");
  };
  await checkAllowed();
  // First, so that if Firebase fails nothing is deleted yet and the customer can try again.
  await deleteFirebaseUser(user.firebaseUid);

  await inTransaction(async (session) => {
    // Checked again, in case an order was placed or cancelled a moment ago.
    await checkAllowed(session);
    await Order.updateMany(
      { userId, statusHistory: { $elemMatch: { status: "cancelled", by: "customer" } } },
      { $unset: { cancelReason: "" } },
      { session },
    );
    await Order.updateMany(
      { userId },
      {
        $set: {
          userId: null,
          "address.name": "Deleted customer",
          "address.phone": "",
          "address.line1": "",
          "address.location": null,
        },
        $unset: { "address.landmark": "", "statusHistory.$[change].note": "" },
      },
      { arrayFilters: [{ "change.by": "customer" }], session },
    );
    await Address.deleteMany({ userId }, { session });
    await Session.deleteMany({ ownerId: userId, ownerType: "user" }, { session });
    await User.deleteOne({ _id: userId }, { session });
  });
}
