import { type ClientSession, type Model, type QueryFilter, Types } from "mongoose";
import type { z } from "zod";
import {
  type AdminProductQuery,
  type BannerInput,
  type CategoryInput,
  type CreatePincodeBody,
  MAX_BANNERS,
  type ProductInput,
  type SlotInput,
  type StockAdjustBody,
  type UpdatePincodeBody,
} from "#shared";
import { badRequest, conflict, invalidField, notFound, refused } from "../../lib/errors.ts";
import {
  escapeRegex,
  inTransaction,
  isDuplicateKey,
  slugify,
  uniqueSlug,
} from "../../lib/mongo.ts";
import { findPage, type Paged } from "../../lib/pagination.ts";
import { assertImages } from "../media/media.service.ts";
import {
  Banner,
  type BannerDoc,
  Category,
  type CategoryDoc,
  Pincode,
  type PincodeDoc,
  Product,
  type ProductDoc,
  Slot,
  type SlotDoc,
} from "./catalog.models.ts";
import { BANNER_ORDER, CATEGORY_ORDER, productsByName } from "./catalog.service.ts";

/** A product form after validation, with its defaults filled in. */
type ProductForm = z.output<typeof ProductInput>;

/**
 * Puts a category or banner at `position` and numbers the whole list 0, 1, 2… again, so no two
 * share a place. `list` is the list before the change, in its order. Returns the place it got.
 */
async function place(
  model: unknown,
  list: { _id: Types.ObjectId }[],
  id: Types.ObjectId,
  position: number | undefined,
  session: ClientSession,
): Promise<number> {
  const now = list.findIndex((item) => item._id.equals(id));
  const ids = list.map((item) => item._id).filter((other) => !other.equals(id));
  const last = ids.length;
  const at = Math.min(position ?? (now === -1 ? last : now), last);
  ids.splice(at, 0, id);
  await (model as Model<{ sortOrder: number }>).bulkWrite(
    ids.map((_id, sortOrder) => ({
      updateOne: { filter: { _id }, update: { $set: { sortOrder } } },
    })),
    { session },
  );
  return at;
}

// ── Pincodes ─────────────────────────────────────────────────────────────────────────────────

export async function listPincodes(): Promise<PincodeDoc[]> {
  return Pincode.find().sort({ code: 1 }).lean();
}

export async function createPincode(input: CreatePincodeBody): Promise<PincodeDoc> {
  try {
    return await inTransaction(async (session) => {
      const [pincode] = await Pincode.create([{ code: input.code, area: input.area }], { session });
      if (!pincode) throw new Error("Pincode wasn't created");
      if (input.addToAllProducts) {
        await Product.updateMany({}, { $addToSet: { pincodes: input.code } }, { session });
      }
      return pincode.toObject();
    });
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
  return Category.find().sort(CATEGORY_ORDER).lean();
}

export async function createCategory(input: CategoryInput): Promise<CategoryDoc> {
  if (input.imageId) await assertImages([input.imageId], "category");
  const slug = input.slug ?? (await uniqueSlug(slugify(input.name), categorySlugTaken));
  return saveUnique("This link name is already used by another category", () =>
    inTransaction(async (session) => {
      const list = await Category.find().sort(CATEGORY_ORDER).session(session).lean();
      const [created] = await Category.create(
        [{ ...input, slug, imageId: input.imageId ?? null }],
        { session },
      );
      if (!created) throw new Error("Category wasn't created");
      const sortOrder = await place(Category, list, created._id, input.sortOrder, session);
      return { ...created.toObject(), sortOrder };
    }),
  );
}

export async function updateCategory(
  id: Types.ObjectId,
  input: Partial<CategoryInput>,
): Promise<CategoryDoc> {
  if (input.imageId) await assertImages([input.imageId], "category");
  const { sortOrder: position, ...fields } = input;
  return saveUnique("This link name is already used by another category", () =>
    inTransaction(async (session) => {
      const list = await Category.find().sort(CATEGORY_ORDER).session(session).lean();
      const category = await Category.findByIdAndUpdate(
        id,
        { $set: fields },
        { returnDocument: "after", lean: true, session },
      );
      if (!category) throw notFound("Category");
      return { ...category, sortOrder: await place(Category, list, id, position, session) };
    }),
  );
}

const categorySlugTaken = async (slug: string) => Boolean(await Category.exists({ slug }));

// ── Products ─────────────────────────────────────────────────────────────────────────────────

export async function listAllProducts(query: AdminProductQuery): Promise<Paged<ProductDoc>> {
  const filter: QueryFilter<ProductDoc> = {};
  if (query.q) filter.name = { $regex: escapeRegex(query.q), $options: "i" };
  if (query.categoryId) filter.categoryId = new Types.ObjectId(query.categoryId);
  return findPage(productsByName(filter), query.page);
}

export async function getProductById(id: Types.ObjectId): Promise<ProductDoc> {
  const product = await Product.findById(id).lean();
  if (!product) throw notFound("Product");
  return product;
}

async function checkProductInput(input: ProductForm): Promise<void> {
  if (!(await Category.exists({ _id: input.categoryId }))) {
    throw badRequest("Choose a category that exists");
  }
  await assertImages(input.imageIds, "product");
  const known = await Pincode.countDocuments({ code: { $in: input.pincodes } });
  if (known !== new Set(input.pincodes).size)
    throw badRequest("One of the pincodes isn't in the list");
}

/** The fields the form saves as they are, for a new product and an existing one. */
const productFields = (input: ProductForm) => ({
  name: input.name,
  description: input.description,
  categoryId: input.categoryId,
  imageIds: input.imageIds,
  pincodes: [...new Set(input.pincodes)],
  isActive: input.isActive,
});

const newVariant = ({
  label,
  mrp,
  price,
  isActive,
  stock = 0,
}: ProductForm["variants"][number]) => ({
  label,
  mrp,
  price,
  isActive,
  stock,
});

export async function createProduct(input: ProductForm): Promise<ProductDoc> {
  await checkProductInput(input);
  const slug = input.slug ?? (await uniqueSlug(slugify(input.name), productSlugTaken));
  return saveUnique("This link name is already used by another product", async () =>
    (
      await Product.create({
        ...productFields(input),
        slug,
        variants: input.variants.map(newVariant),
      })
    ).toObject(),
  );
}

/**
 * Saves the edit form. Stock is never written here: existing variants get only their label,
 * prices and on/off switch updated, field by field, so an order placed while the admin was
 * editing keeps its stock change. Variants are never deleted, only switched off.
 */
export async function updateProduct(id: Types.ObjectId, input: ProductForm): Promise<ProductDoc> {
  await checkProductInput(input);

  await saveUnique("This link name is already used by another product", () =>
    inTransaction(async (session) => {
      const product = await Product.findById(id, { variants: 1 }).session(session).lean();
      if (!product) throw notFound("Product");
      const existingIds = new Set(product.variants.map((v) => String(v._id)));

      const set: Record<string, unknown> = {
        ...productFields(input),
        ...(input.slug && { slug: input.slug }),
      };
      const arrayFilters: Record<string, Types.ObjectId>[] = [];
      input.variants.forEach((v, i) => {
        if (!v.id) return;
        if (!existingIds.has(v.id))
          throw badRequest("One of the sizes doesn't belong to this product");
        const at = `variants.$[v${i}]`;
        set[`${at}.label`] = v.label;
        set[`${at}.mrp`] = v.mrp;
        set[`${at}.price`] = v.price;
        set[`${at}.isActive`] = v.isActive;
        arrayFilters.push({ [`v${i}._id`]: new Types.ObjectId(v.id) });
      });

      await Product.updateOne({ _id: id }, { $set: set }, { arrayFilters, session });
      const added = input.variants.filter((v) => !v.id).map(newVariant);
      if (added.length) {
        await Product.updateOne(
          { _id: id },
          { $push: { variants: { $each: added } } },
          { session },
        );
      }
    }),
  );
  return getProductById(id);
}

/**
 * Adds or removes stock that isn't in any order. Units already ordered were taken out of
 * `stock` when the order was placed, so they can never be removed here.
 */
export async function adjustStock(
  productId: Types.ObjectId,
  variantId: Types.ObjectId,
  body: StockAdjustBody,
): Promise<number> {
  const change = body.change ?? 0;
  const stockIn = (product: ProductDoc) =>
    product.variants.find((v) => v._id.equals(variantId))?.stock ?? 0;

  const updated = await Product.findOneAndUpdate(
    {
      _id: productId,
      // Only where the result stays at 0 or more.
      variants: { $elemMatch: { _id: variantId, stock: { $gte: Math.max(0, -change) } } },
    },
    body.setToZero
      ? { $set: { "variants.$[v].stock": 0 } }
      : { $inc: { "variants.$[v].stock": change } },
    { arrayFilters: [{ "v._id": variantId }], returnDocument: "after", lean: true },
  );
  if (updated) return stockIn(updated);

  const product = await Product.findOne({ _id: productId, "variants._id": variantId }).lean();
  if (!product) throw notFound("Product");
  throw refused(
    "INVALID_STATE",
    `Only ${stockIn(product)} in stock, so you can't remove that many`,
  );
}

const productSlugTaken = async (slug: string) => Boolean(await Product.exists({ slug }));

// ── Banners ──────────────────────────────────────────────────────────────────────────────────

export async function listAllBanners(): Promise<BannerDoc[]> {
  return Banner.find().sort(BANNER_ORDER).lean();
}

/** Refuses to switch on (or bring back an ended) banner when the others take every place. */
function assertBannerPlace(input: BannerInput, others: BannerDoc[]): void {
  const now = new Date();
  const takesPlace = (b: { isActive?: boolean | undefined; endsAt?: Date | string | undefined }) =>
    b.isActive !== false && (!b.endsAt || new Date(b.endsAt) > now);
  if (takesPlace(input) && others.filter(takesPlace).length >= MAX_BANNERS) {
    throw invalidField(
      "isActive",
      `${MAX_BANNERS} banners are already on. Switch one off to show this one.`,
    );
  }
}

export async function createBanner(input: BannerInput): Promise<BannerDoc> {
  await assertImages([input.imageId], "banner");
  return inTransaction(async (session) => {
    const list = await Banner.find().sort(BANNER_ORDER).session(session).lean();
    assertBannerPlace(input, list);
    const [created] = await Banner.create([input], { session });
    if (!created) throw new Error("Banner wasn't created");
    const sortOrder = await place(Banner, list, created._id, input.sortOrder, session);
    return { ...created.toObject(), sortOrder };
  });
}

export async function updateBanner(id: Types.ObjectId, input: BannerInput): Promise<BannerDoc> {
  await assertImages([input.imageId], "banner");
  return inTransaction(async (session) => {
    const list = await Banner.find().sort(BANNER_ORDER).session(session).lean();
    assertBannerPlace(
      input,
      list.filter((b) => !b._id.equals(id)),
    );
    // The whole banner is replaced, so a date cleared in the form is removed.
    const banner = await Banner.findOneAndReplace({ _id: id }, input, {
      returnDocument: "after",
      lean: true,
      session,
    });
    if (!banner) throw notFound("Banner");
    return { ...banner, sortOrder: await place(Banner, list, id, input.sortOrder, session) };
  });
}

// ── Slots ────────────────────────────────────────────────────────────────────────────────────

export async function listAllSlots(): Promise<SlotDoc[]> {
  return Slot.find().sort({ startTime: 1 }).lean();
}

export async function createSlot(input: SlotInput): Promise<SlotDoc> {
  return (await Slot.create(input)).toObject();
}

export async function updateSlot(id: Types.ObjectId, input: Partial<SlotInput>): Promise<SlotDoc> {
  const slot = await Slot.findByIdAndUpdate(
    id,
    { $set: input },
    { returnDocument: "after", lean: true },
  );
  if (!slot) throw notFound("Slot");
  return slot;
}

/** Runs `save`, turning a duplicate slug into a clear message. */
async function saveUnique<T>(message: string, save: () => Promise<T>): Promise<T> {
  try {
    return await save();
  } catch (err) {
    if (isDuplicateKey(err, "slug")) throw conflict(message);
    throw err;
  }
}
