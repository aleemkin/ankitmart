import type { Query } from "mongoose";
import { PAGE_SIZE } from "#shared";

export interface Paged<T> {
  items: T[];
  page: number;
  hasMore: boolean;
  total: number;
}

/** Runs a `find` query for one page (numbered from 1), and counts everything it matches. */
export async function findPage<T>(
  query: Query<unknown[], unknown, unknown, T>,
  page: number,
): Promise<Paged<T>> {
  const [items, total] = await Promise.all([
    query
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean<T[]>(),
    query.model.countDocuments(query.getFilter()),
  ]);
  return { items, page, total, hasMore: page * PAGE_SIZE < total };
}
