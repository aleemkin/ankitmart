import mongoose, { type ClientSession, Types } from "mongoose";
import { notFound } from "./errors.ts";

/** Runs `fn` in a MongoDB transaction. Retries automatically on transient write conflicts. */
export function inTransaction<T>(fn: (session: ClientSession) => Promise<T>): Promise<T> {
  return mongoose.connection.transaction(fn);
}

/** True for a duplicate key error. */
export function isDuplicateKey(err: unknown): boolean {
  return typeof err === "object" && err !== null && "code" in err && err.code === 11000;
}

/** Turns an id from the URL into an ObjectId, or answers 404 if it can't be one. */
export function objectId(id: string, what = "Page"): Types.ObjectId {
  if (!Types.ObjectId.isValid(id)) throw notFound(what);
  return new Types.ObjectId(id);
}

export const iso = (date: Date): string => date.toISOString();
