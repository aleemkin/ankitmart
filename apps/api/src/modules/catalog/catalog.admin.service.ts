import type { Types } from "mongoose";
import type { CategoryInput, CreatePincodeBody, UpdatePincodeBody } from "#shared";
import { conflict, notFound } from "../../lib/errors.ts";
import { isDuplicateKey, slugify, uniqueSlug } from "../../lib/mongo.ts";
import { assertImages } from "../media/media.service.ts";
import { Category, type CategoryDoc, Pincode, type PincodeDoc } from "./catalog.models.ts";

// ── Pincodes ─────────────────────────────────────────────────────────────────────────────────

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

// ── Categories ───────────────────────────────────────────────────────────────────────────────

export async function listAllCategories(): Promise<CategoryDoc[]> {
  return Category.find().sort({ sortOrder: 1, name: 1 }).lean();
}

export async function createCategory(input: CategoryInput): Promise<CategoryDoc> {
  if (input.imageId) await assertImages([input.imageId], "category");
  const slug = input.slug ?? (await uniqueSlug(slugify(input.name), categorySlugTaken));
  return saveUnique("This link name is already used by another category", async () =>
    (await Category.create({ ...input, slug, imageId: input.imageId ?? null })).toObject(),
  );
}

export async function updateCategory(
  id: Types.ObjectId,
  input: Partial<CategoryInput>,
): Promise<CategoryDoc> {
  if (input.imageId) await assertImages([input.imageId], "category");
  const category = await saveUnique("This link name is already used by another category", () =>
    Category.findByIdAndUpdate(id, { $set: input }, { returnDocument: "after", lean: true }),
  );
  if (!category) throw notFound("Category");
  return category;
}

const categorySlugTaken = async (slug: string) => Boolean(await Category.exists({ slug }));

/** Runs `save`, turning a duplicate slug into a clear message. */
async function saveUnique<T>(message: string, save: () => Promise<T>): Promise<T> {
  try {
    return await save();
  } catch (err) {
    if (isDuplicateKey(err, "slug")) throw conflict(message);
    throw err;
  }
}
