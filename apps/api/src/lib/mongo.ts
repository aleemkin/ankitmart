import { Types } from "mongoose";
import { notFound } from "./errors.ts";

/** True for a duplicate key error. */
export function isDuplicateKey(err: unknown): boolean {
  return typeof err === "object" && err !== null && "code" in err && err.code === 11000;
}

/** Turns an id from the URL into an ObjectId, or answers 404 if it can't be one. */
export function objectId(id: string): Types.ObjectId {
  if (!Types.ObjectId.isValid(id)) throw notFound();
  return new Types.ObjectId(id);
}

export const iso = (date: Date): string => date.toISOString();
