import { model, Schema, type Types } from "mongoose";

export type OwnerType = "user" | "admin";

/** One logged-in device. Logging out, blocking or deleting an account removes its sessions. */
interface SessionDoc {
  _id: Types.ObjectId;
  ownerId: Types.ObjectId;
  ownerType: OwnerType;
  /** SHA-256 of the refresh token. The token itself is never stored. */
  refreshTokenHash: string;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const sessionSchema = new Schema<SessionDoc>(
  {
    ownerId: { type: Schema.Types.ObjectId, required: true, index: true },
    ownerType: { type: String, enum: ["user", "admin"], required: true },
    refreshTokenHash: { type: String, required: true, unique: true },
    // MongoDB deletes expired sessions by itself (a TTL index).
    expiresAt: { type: Date, required: true, expires: 0 },
  },
  { timestamps: true },
);

export const Session = model<SessionDoc>("Session", sessionSchema);
