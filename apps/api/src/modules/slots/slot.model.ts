import { model, Schema, type Types } from "mongoose";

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
