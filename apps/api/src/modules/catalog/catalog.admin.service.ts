import type { CreatePincodeBody, UpdatePincodeBody } from "#shared";
import { conflict, notFound } from "../../lib/errors.ts";
import { isDuplicateKey } from "../../lib/mongo.ts";
import { Pincode, type PincodeDoc } from "./catalog.models.ts";

export async function listPincodes(): Promise<PincodeDoc[]> {
  return Pincode.find().sort({ code: 1 }).lean();
}

export async function createPincode(input: CreatePincodeBody): Promise<PincodeDoc> {
  try {
    return (await Pincode.create(input)).toObject();
  } catch (err) {
    if (isDuplicateKey(err)) throw conflict(`Pincode ${input.code} is already in the list`);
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
