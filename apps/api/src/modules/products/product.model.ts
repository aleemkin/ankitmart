import { model, Schema, type Types } from "mongoose";

const isWholeNumber = { validator: Number.isInteger, message: "Must be a whole number" };

export interface VariantDoc {
  _id: Types.ObjectId;
  label: string;
  /** Paise. */
  mrp: number;
  /** Paise. */
  price: number;
  /** Units still available to order. Changed only by orders, cancellations and adjustments. */
  stock: number;
  isActive: boolean;
}

export interface ProductDoc {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  description: string;
  categoryId: Types.ObjectId;
  imageIds: string[];
  /** The pincodes this product is sold in. */
  pincodes: string[];
  isActive: boolean;
  variants: VariantDoc[];
  /** Goes up with every change of what the product form holds. Missing on older products: 0. */
  revision?: number;
  createdAt: Date;
  updatedAt: Date;
}

const variantSchema = new Schema<VariantDoc>({
  label: { type: String, required: true, trim: true },
  mrp: { type: Number, required: true, min: 0, validate: isWholeNumber },
  price: { type: Number, required: true, min: 0, validate: isWholeNumber },
  stock: { type: Number, required: true, min: 0, default: 0, validate: isWholeNumber },
  isActive: { type: Boolean, default: true },
});

const productSchema = new Schema<ProductDoc>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true },
    description: { type: String, default: "" },
    categoryId: { type: Schema.Types.ObjectId, required: true, index: true },
    imageIds: { type: [String], default: [] },
    pincodes: { type: [String], default: [], index: true },
    isActive: { type: Boolean, default: true },
    variants: { type: [variantSchema], default: [] },
    revision: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const Product = model<ProductDoc>("Product", productSchema);
