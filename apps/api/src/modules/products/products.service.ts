import type { QueryFilter } from "mongoose";
import type { AdminProduct, Product as ProductDto, ProductQuery, Variant } from "#shared";
import { notFound } from "../../lib/errors.ts";
import { escapeRegex, iso } from "../../lib/mongo.ts";
import { findPage, type Paged } from "../../lib/pagination.ts";
import { hiddenCategories } from "../categories/categories.service.ts";
import { Category, type CategoryDoc } from "../categories/category.model.ts";
import { productImage } from "../media/media.service.ts";
import { Pincode } from "../pincodes/pincode.model.ts";
import { Product, type ProductDoc, type VariantDoc } from "./product.model.ts";

const toVariant = ({ _id, label, mrp, price, stock, isActive }: VariantDoc): Variant => ({
  id: String(_id),
  label,
  mrp,
  price,
  stock,
  isActive,
});

/** A product as customers see it: only its active variants. */
export const toProduct = (p: ProductDoc): ProductDto => ({
  id: String(p._id),
  name: p.name,
  slug: p.slug,
  description: p.description,
  categoryId: String(p.categoryId),
  images: p.imageIds.map(productImage),
  variants: p.variants.filter((v) => v.isActive).map(toVariant),
});

export const toAdminProduct = (p: ProductDoc): AdminProduct => ({
  ...toProduct(p),
  variants: p.variants.map(toVariant),
  pincodes: p.pincodes,
  isActive: p.isActive,
  revision: p.revision ?? 0,
  createdAt: iso(p.createdAt),
  updatedAt: iso(p.updatedAt),
});

/**
 * Which products a customer may see: those sold in their pincode, or without one, in any
 * pincode. A switched-off pincode or category has no products.
 */
async function visibleIn(pincode: string | undefined): Promise<QueryFilter<ProductDoc>> {
  const [active, hidden] = await Promise.all([
    Pincode.distinct("code", { isActive: true, ...(pincode && { code: pincode }) }),
    hiddenCategories(),
  ]);
  return {
    isActive: true,
    "variants.isActive": true,
    pincodes: { $in: active },
    categoryId: { $nin: hidden },
  };
}

/**
 * Products from A to Z, whether their names start with a capital letter or not. The id settles
 * equal names, so that no product is on two pages or on none.
 */
export const productsByName = (filter: QueryFilter<ProductDoc>) =>
  Product.find(filter).collation({ locale: "en" }).sort({ name: 1, _id: 1 });

export async function listProducts(query: ProductQuery): Promise<Paged<ProductDoc>> {
  const filter = await visibleIn(query.pincode);

  if (query.category) {
    const category = await Category.findOne({ slug: query.category, isActive: true }).lean();
    if (!category) return { items: [], page: query.page, total: 0, hasMore: false };
    filter.categoryId = category._id;
  }
  const words = query.q?.split(/\s+/).filter(Boolean) ?? [];
  if (!words.length) return findPage(productsByName(filter), query.page);

  const page = await findPage(productsByName({ ...filter, ...matchesWords(words) }), query.page);
  if (page.total > 0) return page;
  // Only when nothing has such a name: "oil" shouldn't list all of Oils & Masalas.
  const categories = await Category.find({ isActive: true }, { name: 1 }).lean();
  return findPage(productsByName({ ...filter, ...matchesWords(words, categories) }), query.page);
}

/**
 * Products that have every word, in any order, in their name, in a size customers can choose or
 * in the name of one of `categories`. A size alone isn't enough: "500 g" is on half the shop.
 */
function matchesWords(
  words: string[],
  categories: Pick<CategoryDoc, "_id" | "name">[] = [],
): QueryFilter<ProductDoc> {
  const inName = (word: string): QueryFilter<ProductDoc>[] => {
    const text = new RegExp(escapeRegex(word), "i");
    const named = categories.filter((c) => text.test(c.name)).map((c) => c._id);
    return [{ name: text }, ...(named.length ? [{ categoryId: { $in: named } }] : [])];
  };
  const inSize = (word: string): QueryFilter<ProductDoc> => {
    // "500ml" finds "500 ml" too: most people type a size without the space.
    const size = escapeRegex(word).replace(/(\d)(?=[a-z])/gi, "$1\\s*");
    return { variants: { $elemMatch: { isActive: true, label: new RegExp(size, "i") } } };
  };
  // A single letter, such as the g of "500 g", is in most names and says nothing.
  const telling = words.filter((word) => word.length > 1);
  return {
    $and: [
      ...words.map((word) => ({ $or: [...inName(word), inSize(word)] })),
      { $or: (telling.length ? telling : words).flatMap(inName) },
    ],
  };
}

export async function getProduct(slug: string, pincode: string | undefined): Promise<ProductDoc> {
  const product = await Product.findOne({ ...(await visibleIn(pincode)), slug }).lean();
  if (!product) throw notFound("Product");
  return product;
}
