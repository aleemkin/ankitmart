import { model, Schema } from "mongoose";
import { APP_THEMES, type Settings as SettingsDto } from "#shared";

/** The single settings document. Its fields match the `Settings` schema exactly. */
interface SettingsDoc extends SettingsDto {
  key: "main";
}

export const DEFAULT_SETTINGS: SettingsDto = {
  shopName: "AnkitMart",
  shopPhone: "",
  upiVpa: "",
  codEnabled: true,
  // Turned on by the admin after adding the shop's UPI ID.
  upiEnabled: false,
  expressEnabled: false,
  minOrderValue: 0,
  deliveryFee: 0,
  expressFee: 0,
  storeOpen: true,
  appTheme: "classic",
};

export const SettingsModel = model<SettingsDoc>(
  "Settings",
  new Schema<SettingsDoc>({
    key: { type: String, required: true, unique: true, default: "main" },
    shopName: { type: String, required: true },
    shopPhone: { type: String, default: "" },
    upiVpa: { type: String, default: "" },
    codEnabled: { type: Boolean, required: true },
    upiEnabled: { type: Boolean, required: true },
    expressEnabled: { type: Boolean, required: true },
    minOrderValue: { type: Number, required: true, min: 0 },
    deliveryFee: { type: Number, required: true, min: 0 },
    expressFee: { type: Number, required: true, min: 0 },
    storeOpen: { type: Boolean, required: true },
    appTheme: { type: String, enum: APP_THEMES, default: "classic" },
  }),
  "settings",
);
