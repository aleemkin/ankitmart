import { model, Schema, type Types } from "mongoose";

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
