import type { QueryFilter } from "mongoose";
import type { AdminProduct, Product as ProductDto, ProductQuery, Variant } from "#shared";
import { notFound } from "../../lib/errors.ts";
import { escapeRegex, iso } from "../../lib/mongo.ts";
import { findPage, type Paged } from "../../lib/pagination.ts";
import { hiddenCategories } from "../categories/categories.service.ts";
import { Category } from "../categories/category.model.ts";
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
  if (query.q) filter.name = { $regex: escapeRegex(query.q), $options: "i" };

  return findPage(productsByName(filter), query.page);
}

export async function getProduct(slug: string, pincode: string | undefined): Promise<ProductDoc> {
  const product = await Product.findOne({ ...(await visibleIn(pincode)), slug }).lean();
  if (!product) throw notFound("Product");
  return product;
}
