import { z } from "zod";
import { Id, LatLng, PersonName, Phone, PincodeCode } from "./common.ts";

export const UpdateMeBody = z.object({ name: PersonName }).meta({ id: "UpdateMeBody" });
export type UpdateMeBody = z.infer<typeof UpdateMeBody>;

export const FcmTokenBody = z
  .object({ token: z.string().min(10).max(4096) })
  .meta({ id: "FcmTokenBody" });
export type FcmTokenBody = z.infer<typeof FcmTokenBody>;

/** Whether the customer can delete their account now, and if not, why. */
export const AccountDeletionStatus = z
  .object({
    allowed: z.boolean(),
    reason: z.string().optional(),
  })
  .meta({ id: "AccountDeletionStatus" });
export type AccountDeletionStatus = z.infer<typeof AccountDeletionStatus>;

export const AddressInput = z
  .object({
    /** Such as "Home" or "Work". */
    label: z.string().trim().min(1, "Give this address a name").max(30),
    name: PersonName,
    phone: Phone,
    line1: z.string().trim().min(5, "Enter the full address").max(200),
    landmark: z.string().trim().max(100).optional(),
    pincode: PincodeCode,
    location: LatLng,
    isDefault: z.boolean().optional(),
  })
  .meta({ id: "AddressInput" });
export type AddressInput = z.infer<typeof AddressInput>;

export const Address = z
  .object({
    id: Id,
    label: z.string(),
    name: z.string(),
    phone: Phone,
    line1: z.string(),
    landmark: z.string().optional(),
    pincode: PincodeCode,
    location: LatLng,
    isDefault: z.boolean(),
  })
  .meta({ id: "Address" });
export type Address = z.infer<typeof Address>;

export const AddressList = z.object({ items: z.array(Address) }).meta({ id: "AddressList" });
export type AddressList = z.infer<typeof AddressList>;
