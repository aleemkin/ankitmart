import { model, Schema, type Types } from "mongoose";
import { AdminNotificationType } from "#shared";

/** Shown in the website admin panel until the admin dismisses it. */
export interface AdminNotificationDoc {
  _id: Types.ObjectId;
  type: AdminNotificationType;
  orderId: Types.ObjectId;
  orderNo: string;
  createdAt: Date;
}

export const AdminNotification = model<AdminNotificationDoc>(
  "AdminNotification",
  new Schema<AdminNotificationDoc>(
    {
      type: { type: String, enum: AdminNotificationType.options, required: true },
      orderId: { type: Schema.Types.ObjectId, required: true },
      orderNo: { type: String, required: true },
    },
    { timestamps: { createdAt: true, updatedAt: false } },
  ).index({ createdAt: -1 }),
);

/** The admin's latest position while out delivering. Only the latest one is kept. */
interface AdminLocationDoc {
  _id: Types.ObjectId;
  key: "main";
  /** The login of the phone that is sharing. Only one phone shares at a time. */
  sessionId?: Types.ObjectId;
  lat: number;
  lng: number;
  isSharing: boolean;
  updatedAt: Date;
}

export const AdminLocation = model<AdminLocationDoc>(
  "AdminLocation",
  new Schema<AdminLocationDoc>(
    {
      key: { type: String, required: true, unique: true, default: "main" },
      sessionId: { type: Schema.Types.ObjectId },
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
      isSharing: { type: Boolean, default: false },
    },
    { timestamps: { createdAt: false, updatedAt: true } },
  ),
);
