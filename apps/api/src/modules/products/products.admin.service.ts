import { type QueryFilter, Types } from "mongoose";
import type { z } from "zod";
import {
  type AdminProductQuery,
  MAX_STOCK,
  type ProductInput,
  type StockAdjustBody,
} from "#shared";
import { badRequest, conflict, invalidField, notFound, refused } from "../../lib/errors.ts";
import {
  escapeRegex,
  inTransaction,
  sameText,
  saveUnique,
  slugify,
  uniqueSlug,
} from "../../lib/mongo.ts";
import { findPage, type Paged } from "../../lib/pagination.ts";
import { Category } from "../categories/category.model.ts";
import { assertImages } from "../media/media.service.ts";
import { Pincode } from "../pincodes/pincode.model.ts";
import { Product, type ProductDoc, type VariantDoc } from "./product.model.ts";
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

/** A new or changed name can't be another product's: customers would see the same thing twice. */
async function checkName(name: string, saved?: ProductDoc): Promise<void> {
  if (saved && sameText(name).test(saved.name)) return;
  const same = await Product.findOne({ name: sameText(name) }, { isActive: 1 }).lean();
  if (!same) return;
  const hidden = same.isActive ? "" : " It's hidden.";
  throw invalidField("name", `You already have a product with this name.${hidden}`);
}

/**
 * A new or changed size can't be one the product has already. Sizes that are the same since
 * before can still be saved, or their product couldn't be edited any more.
 */
function checkSizes(sizes: ProductForm["variants"], saved: VariantDoc[] = []): void {
  const labelOf = new Map(saved.map((v) => [String(v._id), v.label]));
  const inForm = new Set(sizes.map((v) => v.id));
  const labels = [
    ...sizes.map((v) => v.label),
    ...saved.filter((v) => !inForm.has(String(v._id))).map((v) => v.label),
  ];
  // Of two in the form, the lower one is the one that was added.
  const repeated = sizes.findLastIndex(({ id, label }, i) => {
    const same = sameText(label);
    const unchanged = id && same.test(labelOf.get(id) ?? "");
    return !unchanged && labels.some((other, at) => at !== i && same.test(other));
  });
  if (repeated >= 0) {
    throw invalidField(`variants.${repeated}.label`, "This product already has this size");
  }
}

/** The box "Link name" turns red, if the form sent one. Otherwise there is no box to mark. */
const slugTaken = (input: ProductForm) => {
  const message = "This link name is already used by another product";
  return input.slug ? invalidField("slug", message) : conflict(message);
};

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
  await checkName(input.name);
  checkSizes(input.variants);
  const slug = input.slug ?? (await uniqueSlug(slugify(input.name), productSlugTaken));
  return saveUnique(slugTaken(input), async () =>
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

  await saveUnique(slugTaken(input), () =>
    inTransaction(async (session) => {
      const product = await Product.findById(id).session(session).lean();
      if (!product) throw notFound("Product");
      if (input.revision !== undefined && input.revision !== (product.revision ?? 0)) {
        throw refused(
          "CONFLICT",
          "This product has changed since you opened this page. Reload to see it, then make your change again.",
        );
      }
      await checkName(input.name, product);
      checkSizes(input.variants, product.variants);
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

      await Product.updateOne(
        { _id: id },
        { $set: set, $inc: { revision: 1 } },
        { arrayFilters, session },
      );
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
  const { change = 0, expectedStock } = body;
  const stockIn = (product: ProductDoc) =>
    product.variants.find((v) => v._id.equals(variantId))?.stock ?? 0;

  const updated = await Product.findOneAndUpdate(
    {
      _id: productId,
      variants: {
        $elemMatch: {
          _id: variantId,
          stock: {
            // Only where the result stays at 0 or more, and what is added stays within the limit.
            $gte: Math.max(0, -change),
            ...(change > 0 && { $lte: MAX_STOCK - change }),
            ...(expectedStock !== undefined && { $eq: expectedStock }),
          },
        },
      },
    },
    body.setToZero
      ? { $set: { "variants.$[v].stock": 0 } }
      : { $inc: { "variants.$[v].stock": change } },
    { arrayFilters: [{ "v._id": variantId }], returnDocument: "after", lean: true },
  );
  if (updated) return stockIn(updated);

  const product = await Product.findOne({ _id: productId, "variants._id": variantId }).lean();
  if (!product) throw notFound("Product");
  const stock = stockIn(product);
  if (expectedStock !== undefined && stock !== expectedStock) {
    throw refused(
      "CONFLICT",
      `The stock is ${stock} now, not ${expectedStock}. Check it and try again.`,
    );
  }
  throw refused(
    "INVALID_STATE",
    change > 0
      ? "A size can have at most 10,000 in stock"
      : `Only ${stock} in stock, so you can't remove that many`,
  );
}

const productSlugTaken = async (slug: string) => Boolean(await Product.exists({ slug }));
