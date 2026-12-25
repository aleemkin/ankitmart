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
