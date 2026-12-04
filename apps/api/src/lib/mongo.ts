import mongoose, { type ClientSession, Types } from "mongoose";
import { notFound } from "./errors.ts";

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

/** Turns an id from the URL into an ObjectId, or answers 404 if it can't be one. */
export function objectId(id: string, what = "Page"): Types.ObjectId {
  if (!Types.ObjectId.isValid(id)) throw notFound(what);
  return new Types.ObjectId(id);
}

/** Escapes text for use inside a regular expression, for search boxes. */
export function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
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
