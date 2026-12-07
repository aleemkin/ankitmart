import type { Settings, UpdateSettingsBody } from "#shared";
import { AppError } from "../../lib/errors.ts";
import { isDuplicateKey } from "../../lib/mongo.ts";
import { DEFAULT_SETTINGS, SettingsModel } from "./settings.model.ts";

function toSettings(doc: Settings): Settings {
  return {
    shopName: doc.shopName,
    upiVpa: doc.upiVpa,
    codEnabled: doc.codEnabled,
    upiEnabled: doc.upiEnabled,
    expressEnabled: doc.expressEnabled,
    minOrderValue: doc.minOrderValue,
    deliveryFee: doc.deliveryFee,
    expressFee: doc.expressFee,
    storeOpen: doc.storeOpen,
  };
}

/** The shop's settings. Created with defaults the first time. */
export async function getSettings(): Promise<Settings> {
  const existing = await SettingsModel.findOne({ key: "main" }).lean();
  if (existing) return toSettings(existing);
  try {
    const created = await SettingsModel.create({ key: "main", ...DEFAULT_SETTINGS });
    return toSettings(created.toObject());
  } catch (err) {
    // Two requests created it at the same moment: use the one that won.
    if (!isDuplicateKey(err)) throw err;
    return getSettings();
  }
}

export async function updateSettings(patch: UpdateSettingsBody): Promise<Settings> {
  const next = { ...(await getSettings()), ...patch };

  if (next.upiEnabled && !next.upiVpa) {
    throw settingsError("upiVpa", "Add the shop's UPI ID before turning on UPI payments");
  }
  if (!next.codEnabled && !next.upiEnabled) {
    throw settingsError("codEnabled", "Keep at least one payment method on");
  }

  const updated = await SettingsModel.findOneAndUpdate(
    { key: "main" },
    { $set: patch },
    { returnDocument: "after", lean: true },
  );
  if (!updated) throw new Error("Settings disappeared while updating");
  return toSettings(updated);
}

function settingsError(path: string, message: string): AppError {
  return new AppError(400, "VALIDATION_FAILED", message, [{ path, message }]);
}
