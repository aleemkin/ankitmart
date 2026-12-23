import { z } from "zod";
import { Paise, Phone } from "./common.ts";

const UpiVpa = z
  .string()
  .regex(/^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/, "Enter a UPI ID, such as shop@okaxis");

export const Settings = z
  .object({
    shopName: z.string().trim().min(2, "Enter the shop's name").max(60),
    /** The number customers call for help. Empty until the admin sets it. */
    shopPhone: Phone.or(z.literal("")),
    /** Empty until the admin sets the shop's UPI ID. */
    upiVpa: UpiVpa.or(z.literal("")),
    codEnabled: z.boolean(),
    upiEnabled: z.boolean(),
    expressEnabled: z.boolean(),
    minOrderValue: Paise,
    deliveryFee: Paise,
    expressFee: Paise,
    /** Off pauses all orders, such as on a holiday. */
    storeOpen: z.boolean(),
  })
  .meta({ id: "Settings" });
export type Settings = z.infer<typeof Settings>;

export const UpdateSettingsBody = Settings.partial().meta({ id: "UpdateSettingsBody" });
export type UpdateSettingsBody = z.infer<typeof UpdateSettingsBody>;
