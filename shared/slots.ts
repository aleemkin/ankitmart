import { z } from "zod";
import { DateOnly, Id, Paise } from "./common.ts";

/** A 24-hour time in India time, such as "17:00". */
const TimeOfDay = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM, such as 17:00");

export const Slot = z
  .object({
    id: Id,
    /** Such as "5–7 PM". */
    label: z.string(),
    startTime: TimeOfDay,
    isActive: z.boolean(),
  })
  .meta({ id: "Slot" });
export type Slot = z.infer<typeof Slot>;

export const SlotList = z.object({ items: z.array(Slot) }).meta({ id: "SlotList" });
export type SlotList = z.infer<typeof SlotList>;

export const SlotInput = z
  .object({
    label: z.string().trim().min(1, "Enter a label, such as 5–7 PM").max(30),
    startTime: TimeOfDay,
    isActive: z.boolean().default(true),
  })
  .meta({ id: "SlotInput" });
export type SlotInput = z.input<typeof SlotInput>;

const DeliveryDay = z
  .object({
    date: DateOnly,
    /** "Today" or "Tomorrow". */
    label: z.string(),
    slots: z.array(z.object({ id: Id, label: z.string() })),
  })
  .meta({ id: "DeliveryDay" });

/** What the customer can choose at checkout right now. */
export const DeliveryOptions = z
  .object({
    days: z.array(DeliveryDay),
    express: z.object({ enabled: z.boolean(), fee: Paise }),
  })
  .meta({ id: "DeliveryOptions" });
export type DeliveryOptions = z.infer<typeof DeliveryOptions>;
