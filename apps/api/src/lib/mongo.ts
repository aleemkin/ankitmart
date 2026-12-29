import mongoose, { type ClientSession } from "mongoose";
import type { AppError } from "./errors.ts";

/** Runs `fn` in a MongoDB transaction. Retries automatically on transient write conflicts. */
export function inTransaction<T>(fn: (session: ClientSession) => Promise<T>): Promise<T> {
  return mongoose.connection.transaction(fn);
}

/** True for a duplicate key error, optionally only for one field of the unique index. */
export function isDuplicateKey(err: unknown, field?: string): boolean {
  if (typeof err !== "object" || err === null || !("code" in err) || err.code !== 11000) {
    return false;
  }
  if (!field) return true;
  const keyPattern = "keyPattern" in err ? (err.keyPattern as Record<string, unknown>) : {};
  return field in keyPattern;
}

/** Escapes text for use inside a regular expression, for search boxes. */
export function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Matches the same text with other capitals or spaces: "snacks" is " Snacks". For names and labels. */
export function sameText(text: string): RegExp {
  const words = text.trim().split(/\s+/).map(escapeRegex);
  return new RegExp(`^\\s*${words.join("\\s+")}\\s*$`, "i");
}

/**
 * The digits to look for when someone searches for a phone number, however it's written:
 * "098765 43210" and "+91 98765-43210" both give "9876543210". Undefined for any other text.
 */
export function phoneDigits(text: string): string | undefined {
  // Numbers copied from contact and chat apps can carry invisible characters (\p{Cf}).
  const clean = text.replace(/\p{Cf}/gu, "");
  if (!/^[+\d\s()-]*$/.test(clean)) return undefined;
  const digits = clean.replace(/\D/g, "").replace(/^0+/, "");
  return digits.replace(/^91(?=\d{10}$)/, "") || undefined;
}

/** Makes a URL-safe slug from a name: "Basmati Rice (1 kg)" → "basmati-rice-1-kg". */
export function slugify(name: string): string {
  const slug = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "item";
}

/** Returns `base`, or `base-2`, `base-3`, … if it's taken. */
export async function uniqueSlug(
  base: string,
  isTaken: (slug: string) => Promise<boolean>,
): Promise<string> {
  let slug = base;
  for (let n = 2; await isTaken(slug); n++) slug = `${base}-${n}`;
  return slug;
}

export const iso = (date: Date): string => date.toISOString();

/** Runs `save`, turning a duplicate slug into a clear error. */
export async function saveUnique<T>(taken: AppError, save: () => Promise<T>): Promise<T> {
  try {
    return await save();
  } catch (err) {
    if (isDuplicateKey(err, "slug")) throw taken;
    throw err;
  }
}
