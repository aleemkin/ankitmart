import { Settings, type UpdateSettingsBody } from "#shared";
import { invalidField } from "../../lib/errors.ts";
import { isDuplicateKey } from "../../lib/mongo.ts";
import { DEFAULT_SETTINGS, SettingsModel } from "./settings.model.ts";

/** Settings added after the document was saved get their default value. */
const toSettings = (doc: Partial<Settings>): Settings =>
  Settings.parse({ ...DEFAULT_SETTINGS, ...doc });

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
  const current = await getSettings();
  const next = { ...current, ...patch };

  // The payment link of an unpaid order is made from the UPI ID in use now.
  if (current.upiVpa && !next.upiVpa) {
    throw invalidField(
      "upiVpa",
      "Keep the UPI ID: unpaid orders may still need it. To stop UPI payments, switch them off.",
    );
  }
  if (next.upiEnabled && !next.upiVpa) {
    throw invalidField("upiVpa", "Add the shop's UPI ID before turning on UPI payments");
  }
  if (!next.codEnabled && !next.upiEnabled) {
    throw invalidField("codEnabled", "Keep at least one payment method on");
  }

  const updated = await SettingsModel.findOneAndUpdate(
    { key: "main" },
    { $set: patch },
    { returnDocument: "after", lean: true },
  );
  if (!updated) throw new Error("Settings disappeared while updating");
  return toSettings(updated);
}
