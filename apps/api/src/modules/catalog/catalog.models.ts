import { model, Schema, type Types } from "mongoose";

// ── Pincodes ─────────────────────────────────────────────────────────────────────────────────

/** A pincode the shop delivers to. Deactivated, never deleted. */
export interface PincodeDoc {
  _id: Types.ObjectId;
  code: string;
  area: string;
  isActive: boolean;
  /** Roughly the middle of the area, for matching a customer's GPS position to it. */
  pin?: { lat: number; lng: number } | null;
}

export const Pincode = model<PincodeDoc>(
  "Pincode",
  new Schema<PincodeDoc>({
    code: { type: String, required: true, unique: true },
    area: { type: String, required: true, trim: true },
    isActive: { type: Boolean, default: true },
    pin: {
      type: new Schema({ lat: Number, lng: Number }, { _id: false }),
      default: null,
    },
  }),
);

// ── Categories ───────────────────────────────────────────────────────────────────────────────

export interface CategoryDoc {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  imageId: string | null;
  sortOrder: number;
  isActive: boolean;
}

export const Category = model<CategoryDoc>(
  "Category",
  new Schema<CategoryDoc>({
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true },
    imageId: { type: String, default: null },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  }),
);

// ── Products ─────────────────────────────────────────────────────────────────────────────────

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
  },
  { timestamps: true },
);

export const Product = model<ProductDoc>("Product", productSchema);

// ── Banners ──────────────────────────────────────────────────────────────────────────────────

export interface BannerDoc {
  _id: Types.ObjectId;
  mobileImageId: string;
  desktopImageId: string;
  title?: string;
  link: { type: "none" | "category" | "product" | "url"; value?: string };
  sortOrder: number;
  isActive: boolean;
  startsAt?: Date;
  endsAt?: Date;
}

export const Banner = model<BannerDoc>(
  "Banner",
  new Schema<BannerDoc>({
    mobileImageId: { type: String, required: true },
    desktopImageId: { type: String, required: true },
    title: { type: String, trim: true },
    link: {
      type: { type: String, enum: ["none", "category", "product", "url"], default: "none" },
      value: { type: String },
    },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    startsAt: { type: Date },
    endsAt: { type: Date },
  }),
);

// ── Delivery slots ───────────────────────────────────────────────────────────────────────────

export interface SlotDoc {
  _id: Types.ObjectId;
  label: string;
  /** "HH:MM" in India time. */
  startTime: string;
  isActive: boolean;
}

export const Slot = model<SlotDoc>(
  "Slot",
  new Schema<SlotDoc>({
    label: { type: String, required: true, trim: true },
    startTime: { type: String, required: true },
    isActive: { type: Boolean, default: true },
  }),
);
