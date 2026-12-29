import { z } from "zod";
import {
  Id,
  IsoDateTime,
  PageQuery,
  Paise,
  PincodeCode,
  pageOf,
  Quantity,
  Slug,
} from "./common.ts";
import { ImageId, ProductImage } from "./images.ts";

/**
 * Limits on what the admin types, so that a slip or a scanned barcode isn't saved. They are only
 * in the inputs: what is saved already can always be read.
 */
export const MAX_STOCK = 10_000;
/** ₹1,00,000 in paise. */
export const MAX_PRICE = 100_000_00;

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
  /** Only the products sold there. Without a pincode, all products are listed. */
  pincode: PincodeCode.optional(),
  /** A category slug. */
  category: Slug.optional(),
  /** Search by name. */
  q: z.string().trim().max(60).optional(),
});
export type ProductQuery = z.infer<typeof ProductQuery>;

export const AdminProduct = Product.extend({
  pincodes: z.array(PincodeCode),
  isActive: z.boolean(),
  /** Goes up when what the form holds is changed, not when stock is. */
  revision: z.number().int(),
  createdAt: IsoDateTime,
  updatedAt: IsoDateTime,
}).meta({ id: "AdminProduct" });
export type AdminProduct = z.infer<typeof AdminProduct>;

export const AdminProductPage = pageOf(AdminProduct, "AdminProductPage");
export type AdminProductPage = z.infer<typeof AdminProductPage>;

export const AdminProductQuery = PageQuery.extend({
  q: z.string().trim().max(60).optional(),
  categoryId: Id.optional(),
});
export type AdminProductQuery = z.infer<typeof AdminProductQuery>;

const VariantInput = z
  .object({
    /** Set for an existing variant, left out for a new one. */
    id: Id.optional(),
    label: z.string().trim().min(1, "Enter a size, such as 500 g").max(30),
    mrp: Paise.min(1, "Enter an MRP above ₹0").max(MAX_PRICE, "Enter an MRP up to ₹1,00,000"),
    price: Paise.min(1, "Enter a price above ₹0").max(MAX_PRICE, "Enter a price up to ₹1,00,000"),
    isActive: z.boolean().default(true),
    /** Starting stock of a new variant. Existing stock changes only with a stock adjustment. */
    stock: Quantity.max(MAX_STOCK, "Enter at most 10,000 units").optional(),
  })
  .refine((v) => v.price <= v.mrp, {
    message: "The price can't be more than the MRP",
    path: ["price"],
  })
  .meta({ id: "VariantInput" });

export const ProductInput = z
  .object({
    name: z.string().trim().min(2, "Enter a name").max(100),
    slug: Slug.optional(),
    description: z.string().trim().max(2000).default(""),
    categoryId: Id,
    imageIds: z.array(ImageId).max(8).default([]),
    pincodes: z.array(PincodeCode).min(1, "Choose at least one pincode"),
    isActive: z.boolean().default(true),
    /** Variants are never deleted, only switched off, so past orders always make sense. */
    variants: z
      .array(VariantInput)
      .min(1, "Add at least one size")
      .max(20, "A product can have at most 20 sizes"),
    /** The revision the form was opened with. If the product has another one by now, nothing is saved. */
    revision: z.number().int().optional(),
  })
  .meta({ id: "ProductInput" });
export type ProductInput = z.input<typeof ProductInput>;

export const StockAdjustBody = z
  .object({
    /** Units to add (positive) or remove (negative). */
    change: z.number().int().max(MAX_STOCK, "Enter at most 10,000 units").optional(),
    /** Removes all the stock that isn't in an order. */
    setToZero: z.literal(true).optional(),
    /** The stock the admin saw. If it's different by now, nothing is changed. */
    expectedStock: Quantity.optional(),
  })
  .refine((b) => (b.change !== undefined) !== (b.setToZero !== undefined), {
    message: "Send either change or setToZero",
  })
  .refine((b) => b.change !== 0, { message: "The change can't be 0", path: ["change"] })
  .meta({ id: "StockAdjustBody" });
export type StockAdjustBody = z.infer<typeof StockAdjustBody>;

export const StockResult = z.object({ stock: Quantity }).meta({ id: "StockResult" });
export type StockResult = z.infer<typeof StockResult>;
