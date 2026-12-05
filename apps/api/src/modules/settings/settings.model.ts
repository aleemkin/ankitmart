import { model, Schema } from "mongoose";
import type { Settings as SettingsDto } from "#shared";

/** The single settings document. Its fields match the `Settings` schema exactly. */
interface SettingsDoc extends SettingsDto {
  key: "main";
}

export const DEFAULT_SETTINGS: SettingsDto = {
  shopName: "AnkitMart",
  upiVpa: "",
  codEnabled: true,
  // Turned on by the admin after adding the shop's UPI ID.
  upiEnabled: false,
  minOrderValue: 0,
  deliveryFee: 0,
  storeOpen: true,
};

export const SettingsModel = model<SettingsDoc>(
  "Settings",
  new Schema<SettingsDoc>({
    key: { type: String, required: true, unique: true, default: "main" },
    shopName: { type: String, required: true },
    upiVpa: { type: String, default: "" },
    codEnabled: { type: Boolean, required: true },
    upiEnabled: { type: Boolean, required: true },
    minOrderValue: { type: Number, required: true, min: 0 },
    deliveryFee: { type: Number, required: true, min: 0 },
    storeOpen: { type: Boolean, required: true },
  }),
  "settings",
);
