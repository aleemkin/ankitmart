import { type QueryFilter, Types } from "mongoose";
import type {
  BannerInput,
  CategoryInput,
  CreatePincodeBody,
  ProductInput,
  SlotInput,
  StockAdjustBody,
  UpdatePincodeBody,
} from "#shared";
import { AppError, badRequest, conflict, notFound } from "../../lib/errors.ts";
import {
  escapeRegex,
  inTransaction,
  isDuplicateKey,
  slugify,
  uniqueSlug,
} from "../../lib/mongo.ts";
import { type Paged, paged, pageWindow } from "../../lib/pagination.ts";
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

// ── Products ─────────────────────────────────────────────────────────────────────────────────

export async function listAllProducts(query: {
  page: number;
  q?: string | undefined;
  categoryId?: string | undefined;
}): Promise<Paged<ProductDoc>> {
  const filter: QueryFilter<ProductDoc> = {};
  if (query.q) filter.name = { $regex: escapeRegex(query.q), $options: "i" };
  if (query.categoryId) filter.categoryId = new Types.ObjectId(query.categoryId);
  const { skip, limit } = pageWindow(query.page);
  const [items, total] = await Promise.all([
    Product.find(filter)
      .collation({ locale: "en" })
      .sort({ name: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);
  return paged(items, query.page, total);
}

export async function getProductById(id: Types.ObjectId): Promise<ProductDoc> {
  const product = await Product.findById(id).lean();
  if (!product) throw notFound("Product");
  return product;
}

async function checkProductInput(input: ProductInput): Promise<void> {
  if (!(await Category.exists({ _id: input.categoryId }))) {
    throw badRequest("Choose a category that exists");
  }
  if (input.imageIds?.length) await assertImages(input.imageIds, "product");
  const known = await Pincode.countDocuments({ code: { $in: input.pincodes } });
  if (known !== new Set(input.pincodes).size)
    throw badRequest("One of the pincodes isn't in the list");
}

export async function createProduct(input: ProductInput): Promise<ProductDoc> {
  await checkProductInput(input);
  const slug = input.slug ?? (await uniqueSlug(slugify(input.name), productSlugTaken));
  return saveUnique("This link name is already used by another product", async () =>
    (
      await Product.create({
        name: input.name,
        slug,
        description: input.description ?? "",
        categoryId: input.categoryId,
        imageIds: input.imageIds ?? [],
        pincodes: [...new Set(input.pincodes)],
        isActive: input.isActive ?? true,
        variants: input.variants.map((v) => ({
          label: v.label,
          mrp: v.mrp,
          price: v.price,
          isActive: v.isActive ?? true,
          stock: v.stock ?? 0,
        })),
      })
    ).toObject(),
  );
}

/**
 * Saves the edit form. Stock is never written here: existing variants get only their label,
 * prices and on/off switch updated, field by field, so an order placed while the admin was
 * editing keeps its stock change. Variants are never deleted, only switched off.
 */
export async function updateProduct(id: Types.ObjectId, input: ProductInput): Promise<ProductDoc> {
  await checkProductInput(input);

  await saveUnique("This link name is already used by another product", () =>
    inTransaction(async (session) => {
      const product = await Product.findById(id, { variants: 1 }).session(session).lean();
      if (!product) throw notFound("Product");
      const existingIds = new Set(product.variants.map((v) => String(v._id)));

      const set: Record<string, unknown> = {
        name: input.name,
        description: input.description ?? "",
        categoryId: input.categoryId,
        imageIds: input.imageIds ?? [],
        pincodes: [...new Set(input.pincodes)],
        isActive: input.isActive ?? true,
        ...(input.slug && { slug: input.slug }),
      };
      const arrayFilters: Record<string, Types.ObjectId>[] = [];
      const added: Omit<ProductDoc["variants"][number], "_id">[] = [];

      input.variants.forEach((v, i) => {
        if (!v.id) {
          added.push({
            label: v.label,
            mrp: v.mrp,
            price: v.price,
            isActive: v.isActive ?? true,
            stock: v.stock ?? 0,
          });
          return;
        }
        if (!existingIds.has(v.id))
          throw badRequest("One of the sizes doesn't belong to this product");
        const at = `variants.$[v${i}]`;
        set[`${at}.label`] = v.label;
        set[`${at}.mrp`] = v.mrp;
        set[`${at}.price`] = v.price;
        set[`${at}.isActive`] = v.isActive ?? true;
        arrayFilters.push({ [`v${i}._id`]: new Types.ObjectId(v.id) });
      });

      await Product.updateOne({ _id: id }, { $set: set }, { arrayFilters, session });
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
  const updated = body.setToZero
    ? await Product.findOneAndUpdate(
        { _id: productId, "variants._id": variantId },
        { $set: { "variants.$[v].stock": 0 } },
        { arrayFilters: [{ "v._id": variantId }], returnDocument: "after", lean: true },
      )
    : await Product.findOneAndUpdate(
        {
          _id: productId,
          // Only where the result stays at 0 or more.
          variants: {
            $elemMatch: { _id: variantId, stock: { $gte: Math.max(0, -(body.change ?? 0)) } },
          },
        },
        { $inc: { "variants.$[v].stock": body.change ?? 0 } },
        { arrayFilters: [{ "v._id": variantId }], returnDocument: "after", lean: true },
      );

  if (!updated) {
    const product = await Product.findOne({ _id: productId, "variants._id": variantId }).lean();
    if (!product) throw notFound("Product");
    const stock = product.variants.find((v) => v._id.equals(variantId))?.stock ?? 0;
    throw new AppError(
      409,
      "INVALID_STATE",
      `Only ${stock} in stock, so you can't remove that many`,
    );
  }
  const variant = updated.variants.find((v) => v._id.equals(variantId));
  return variant?.stock ?? 0;
}

const productSlugTaken = async (slug: string) => Boolean(await Product.exists({ slug }));

// ── Banners ──────────────────────────────────────────────────────────────────────────────────

export async function listAllBanners(): Promise<BannerDoc[]> {
  return Banner.find().sort({ sortOrder: 1 }).lean();
}

export async function createBanner(input: BannerInput): Promise<BannerDoc> {
  await assertImages([input.mobileImageId], "banner_mobile");
  await assertImages([input.desktopImageId], "banner_desktop");
  return (await Banner.create(input)).toObject();
}

export async function updateBanner(id: Types.ObjectId, input: BannerInput): Promise<BannerDoc> {
  await assertImages([input.mobileImageId], "banner_mobile");
  await assertImages([input.desktopImageId], "banner_desktop");
  const { startsAt, endsAt, title, ...rest } = input;
  const banner = await Banner.findByIdAndUpdate(
    id,
    {
      $set: {
        ...rest,
        ...(title && { title }),
        ...(startsAt && { startsAt }),
        ...(endsAt && { endsAt }),
      },
      // Clearing a field in the form removes it.
      $unset: {
        ...(!title && { title: "" }),
        ...(!startsAt && { startsAt: "" }),
        ...(!endsAt && { endsAt: "" }),
      },
    },
    { returnDocument: "after", lean: true },
  );
  if (!banner) throw notFound("Banner");
  return banner;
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
