import { model, Schema, type Types } from "mongoose";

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
