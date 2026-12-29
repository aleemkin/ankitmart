import { z } from "zod";

/** A MongoDB ObjectId as it travels over the wire: 24 hex characters. */
export const Id = z.string().regex(/^[a-f0-9]{24}$/, "Invalid id");
export type Id = z.infer<typeof Id>;

/** A date and time in ISO 8601 format, always UTC on the wire. */
export const IsoDateTime = z.iso.datetime();
export type IsoDateTime = z.infer<typeof IsoDateTime>;

/** A calendar date in India time, such as 2026-12-19. */
export const DateOnly = z.iso.date();
export type DateOnly = z.infer<typeof DateOnly>;

/** Money is always whole paise (₹1 = 100 paise), never a decimal number. */
export const Paise = z.number().int().nonnegative();
export type Paise = z.infer<typeof Paise>;

/** A count of units in stock or in a cart. */
export const Quantity = z.number().int().nonnegative();
export type Quantity = z.infer<typeof Quantity>;

/** An Indian mobile number in E.164 format, e.g. +919876543210. */
export const Phone = z.string().regex(/^\+91[6-9]\d{9}$/, "Enter a valid Indian mobile number");
export type Phone = z.infer<typeof Phone>;

/** A 6-digit Indian pincode. */
export const PincodeCode = z.string().regex(/^[1-9]\d{5}$/, "Enter a valid 6-digit pincode");
export type PincodeCode = z.infer<typeof PincodeCode>;

/**
 * A person's name as typed by a customer. It has to be readable: not only invisible characters or
 * signs. Marks (\p{M}) count too, because the vowel signs of Indian scripts are marks.
 */
export const PersonName = z
  .string()
  .trim()
  .min(2, "Enter at least 2 letters")
  .max(60, "Use at most 60 letters")
  .refine(
    (name) => (name.match(/[\p{L}\p{M}\p{N}]/gu) ?? []).length >= 2,
    "Enter at least 2 letters",
  );
export type PersonName = z.infer<typeof PersonName>;

/** A URL-safe name, such as "basmati-rice". */
export const Slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes");
export type Slug = z.infer<typeof Slug>;

/** A point on the map. */
export const LatLng = z
  .object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
  })
  .meta({ id: "LatLng" });
export type LatLng = z.infer<typeof LatLng>;

/**
 * Where a category or banner goes in its list, counted from 0; the others move to make room.
 * Left out, a new one goes last and a saved one stays where it is.
 */
export const ListPosition = z.number().int().min(0).optional();

/** The response of endpoints that only confirm an action. */
export const Ok = z.object({ ok: z.literal(true) }).meta({ id: "Ok" });
export type Ok = z.infer<typeof Ok>;

/** Lists are paged 20 items at a time. */
export const PAGE_SIZE = 20;

export const PageQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
});
export type PageQuery = z.infer<typeof PageQuery>;

/** A page of `item`s, with what the client needs to show "Load more". */
export function pageOf<T extends z.ZodType>(item: T, id: string) {
  return z
    .object({
      items: z.array(item),
      page: z.number().int(),
      hasMore: z.boolean(),
      total: z.number().int(),
    })
    .meta({ id });
}
