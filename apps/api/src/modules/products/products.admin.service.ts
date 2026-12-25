import { type QueryFilter, Types } from "mongoose";
import type { z } from "zod";
import type { AdminProductQuery, ProductInput, StockAdjustBody } from "#shared";
import { badRequest, notFound, refused } from "../../lib/errors.ts";
import { escapeRegex, inTransaction, saveUnique, slugify, uniqueSlug } from "../../lib/mongo.ts";
import { findPage, type Paged } from "../../lib/pagination.ts";
import { Category } from "../categories/category.model.ts";
import { assertImages } from "../media/media.service.ts";
import { Pincode } from "../pincodes/pincode.model.ts";
import { Product, type ProductDoc } from "./product.model.ts";
import { productsByName } from "./products.service.ts";

/** A product form after validation, with its defaults filled in. */
type ProductForm = z.output<typeof ProductInput>;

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
