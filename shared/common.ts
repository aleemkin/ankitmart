import { z } from "zod";

/** A MongoDB ObjectId as it travels over the wire: 24 hex characters. */
export const Id = z.string().regex(/^[a-f0-9]{24}$/, "Invalid id");
export type Id = z.infer<typeof Id>;

/** A date and time in ISO 8601 format, always UTC on the wire. */
export const IsoDateTime = z.iso.datetime();
export type IsoDateTime = z.infer<typeof IsoDateTime>;

/** An Indian mobile number in E.164 format, e.g. +919876543210. */
export const Phone = z.string().regex(/^\+91[6-9]\d{9}$/, "Enter a valid Indian mobile number");
export type Phone = z.infer<typeof Phone>;

/** The response of endpoints that only confirm an action. */
export const Ok = z.object({ ok: z.literal(true) }).meta({ id: "Ok" });
export type Ok = z.infer<typeof Ok>;
