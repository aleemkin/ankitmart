import type { Types } from "mongoose";
import type { DeliveryOptions, Slot as SlotDto, SlotInput } from "#shared";
import { invalidField, notFound } from "../../lib/errors.ts";
import { sameText } from "../../lib/mongo.ts";
import { addDays, istDate, istTime } from "../../lib/time.ts";
import { getSettings } from "../settings/settings.service.ts";
import { Slot, type SlotDoc } from "./slot.model.ts";

export const toSlot = (s: SlotDoc): SlotDto => ({
  id: String(s._id),
  label: s.label,
  startTime: s.startTime,
  isActive: s.isActive,
});

/** Today's slots that haven't started yet, tomorrow's slots, and whether Express is on. */
export async function deliveryOptions(now: Date = new Date()): Promise<DeliveryOptions> {
  const [slots, settings] = await Promise.all([
    Slot.find({ isActive: true }).sort({ startTime: 1 }).lean(),
    getSettings(),
  ]);
  const today = istDate(now);
  const time = istTime(now);
  const pick = (list: SlotDoc[]) => list.map((s) => ({ id: String(s._id), label: s.label }));

  return {
    days: [
      { date: today, label: "Today", slots: pick(slots.filter((s) => s.startTime > time)) },
      { date: addDays(today, 1), label: "Tomorrow", slots: pick(slots) },
    ],
    express: { enabled: settings.expressEnabled, fee: settings.expressFee },
  };
}

/** Whether a slot can still be chosen for this date. */
export async function findBookableSlot(
  slotId: string,
  date: string,
  now: Date = new Date(),
): Promise<SlotDoc | null> {
  const today = istDate(now);
  if (date !== today && date !== addDays(today, 1)) return null;
  const slot = await Slot.findOne({ _id: slotId, isActive: true }).lean();
  if (!slot) return null;
  if (date === today && slot.startTime <= istTime(now)) return null;
  return slot;
}

// ── Admin ─────────────────────────────────────────────────────────────────────────────────────

export async function listAllSlots(): Promise<SlotDoc[]> {
  return Slot.find().sort({ startTime: 1 }).lean();
}

/** Customers see only the label, so they couldn't tell two slots with the same one apart. */
async function checkLabel(label: string): Promise<void> {
  if (await Slot.exists({ label: sameText(label) })) {
    throw invalidField("label", "You already have a slot with this label");
  }
}

export async function createSlot(input: SlotInput): Promise<SlotDoc> {
  await checkLabel(input.label);
  return (await Slot.create(input)).toObject();
}

export async function updateSlot(id: Types.ObjectId, input: Partial<SlotInput>): Promise<SlotDoc> {
  const saved = await Slot.findById(id).lean();
  if (!saved) throw notFound("Slot");
  // Only a changed label: two that are the same already can still be switched off.
  if (input.label && !sameText(input.label).test(saved.label)) await checkLabel(input.label);
  const slot = await Slot.findByIdAndUpdate(
    id,
    { $set: input },
    { returnDocument: "after", lean: true },
  );
  if (!slot) throw notFound("Slot");
  return slot;
}
