import { model, Schema, type Types } from "mongoose";

export interface UserDoc {
  _id: Types.ObjectId;
  firebaseUid: string;
  phone: string;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<UserDoc>(
  {
    firebaseUid: { type: String, required: true, unique: true },
    phone: { type: String, required: true, unique: true },
  },
  { timestamps: true },
);

export const User = model<UserDoc>("User", userSchema);
