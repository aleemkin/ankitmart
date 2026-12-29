import {
  type CreatePincodeBody,
  distanceKm,
  type LatLng,
  NEAR_KM,
  type PincodeCheck,
  type ServedAreaList,
  type UpdatePincodeBody,
} from "#shared";
import { invalidField, notFound } from "../../lib/errors.ts";
import { inTransaction, isDuplicateKey } from "../../lib/mongo.ts";
import { Product } from "../products/product.model.ts";
import { Pincode, type PincodeDoc } from "./pincode.model.ts";

export async function isServed(code: string): Promise<boolean> {
  return Boolean(await Pincode.exists({ code, isActive: true }));
}

/**
 * How far a map pin is from its pincode's area, such as "23 km from Colaba (400005)", when that is
 * too far for both to be right. Null when they agree, or the area has no pin to compare with.
 */
export async function pinTooFar(code: string, pin: LatLng): Promise<string | null> {
  const area = await Pincode.findOne({ code }).lean();
  if (!area?.pin) return null;
  const km = distanceKm(pin, area.pin);
  return km > NEAR_KM ? `${Math.round(km)} km from ${area.area} (${code})` : null;
}

/** Every area the shop delivers to, by name. */
export async function servedAreas(): Promise<ServedAreaList> {
  const items = await Pincode.find({ isActive: true }).sort({ area: 1, code: 1 }).lean();
  return { items: items.map((p) => ({ ...p, pin: p.pin ?? null })) };
}

export async function checkPincode(code: string): Promise<PincodeCheck> {
  const pincode = await Pincode.findOne({ code, isActive: true }).lean();
  return pincode ? { code, serviceable: true, area: pincode.area } : { code, serviceable: false };
}

// ── Admin ─────────────────────────────────────────────────────────────────────────────────────

export async function listPincodes(): Promise<PincodeDoc[]> {
  return Pincode.find().sort({ code: 1 }).lean();
}

export async function createPincode(input: CreatePincodeBody): Promise<PincodeDoc> {
  try {
    return await inTransaction(async (session) => {
      const [pincode] = await Pincode.create([{ code: input.code, area: input.area }], { session });
      if (!pincode) throw new Error("Pincode wasn't created");
      if (input.addToAllProducts) {
        // A product form that is open now doesn't have the new pincode and would remove it again.
        await Product.updateMany(
          {},
          { $addToSet: { pincodes: input.code }, $inc: { revision: 1 } },
          { session },
        );
      }
      return pincode.toObject();
    });
  } catch (err) {
    if (isDuplicateKey(err)) {
      throw invalidField("code", `Pincode ${input.code} is already in the list`);
    }
    throw err;
  }
}

export async function updatePincode(code: string, input: UpdatePincodeBody): Promise<PincodeDoc> {
  const pincode = await Pincode.findOneAndUpdate(
    { code },
    { $set: input },
    { returnDocument: "after", lean: true },
  );
  if (!pincode) throw notFound("Pincode");
  return pincode;
}
