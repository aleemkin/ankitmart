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
