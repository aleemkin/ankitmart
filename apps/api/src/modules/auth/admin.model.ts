import { model, Schema, type Types } from "mongoose";

/** The shop's single admin account. Created and reset with `pnpm admin:set`. */
export interface AdminDoc {
  _id: Types.ObjectId;
  username: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
}

const adminSchema = new Schema<AdminDoc>(
  {
    username: { type: String, required: true, unique: true, trim: true },
    passwordHash: { type: String, required: true },
  },
  { timestamps: true },
);

export const Admin = model<AdminDoc>("Admin", adminSchema);
