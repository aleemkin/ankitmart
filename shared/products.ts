import { z } from "zod";
import { Id, PageQuery, Paise, PincodeCode, pageOf, Quantity, Slug } from "./common.ts";
import { ProductImage } from "./images.ts";

export const Variant = z
  .object({
    id: Id,
    /** Such as "500 g" or "1 L". */
    label: z.string(),
    mrp: Paise,
    price: Paise,
    stock: Quantity,
    isActive: z.boolean(),
  })
  .meta({ id: "Variant" });
export type Variant = z.infer<typeof Variant>;

export const Product = z
  .object({
    id: Id,
    name: z.string(),
    slug: Slug,
    description: z.string(),
    categoryId: Id,
    images: z.array(ProductImage),
    /** Only active variants are shown to customers. */
    variants: z.array(Variant),
  })
  .meta({ id: "Product" });
export type Product = z.infer<typeof Product>;

export const ProductPage = pageOf(Product, "ProductPage");
export type ProductPage = z.infer<typeof ProductPage>;

export const ProductQuery = PageQuery.extend({
  /** Without a pincode, or with one the shop doesn't deliver to, all products are listed. */
  pincode: PincodeCode.optional(),
  /** A category slug. */
  category: Slug.optional(),
  /** Search by name. */
  q: z.string().trim().max(60).optional(),
});
export type ProductQuery = z.infer<typeof ProductQuery>;
