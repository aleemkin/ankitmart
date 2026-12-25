import { model, Schema, type Types } from "mongoose";

export interface BannerDoc {
  _id: Types.ObjectId;
  imageId: string;
  sortOrder: number;
  isActive: boolean;
  startsAt?: Date;
  endsAt?: Date;
}

export const Banner = model<BannerDoc>(
  "Banner",
  new Schema<BannerDoc>({
    imageId: { type: String, required: true },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    startsAt: { type: Date },
    endsAt: { type: Date },
  }),
);
