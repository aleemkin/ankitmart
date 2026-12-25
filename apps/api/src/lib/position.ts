import type { ClientSession, Model, Types } from "mongoose";

/**
 * Puts a category or banner at `position` and numbers the whole list 0, 1, 2… again, so no two
 * share a place. `list` is the list before the change, in its order. Returns the place it got.
 */
export async function place(
  model: unknown,
  list: { _id: Types.ObjectId }[],
  id: Types.ObjectId,
  position: number | undefined,
  session: ClientSession,
): Promise<number> {
  const now = list.findIndex((item) => item._id.equals(id));
  const ids = list.map((item) => item._id).filter((other) => !other.equals(id));
  const last = ids.length;
  const at = Math.min(position ?? (now === -1 ? last : now), last);
  ids.splice(at, 0, id);
  await (model as Model<{ sortOrder: number }>).bulkWrite(
    ids.map((_id, sortOrder) => ({
      updateOne: { filter: { _id }, update: { $set: { sortOrder } } },
    })),
    { session },
  );
  return at;
}
