import { PAGE_SIZE } from "#shared";

export interface Paged<T> {
  items: T[];
  page: number;
  hasMore: boolean;
  total: number;
}

/** Skip and limit for a page number starting at 1. */
export function pageWindow(page: number): { skip: number; limit: number } {
  return { skip: (page - 1) * PAGE_SIZE, limit: PAGE_SIZE };
}

export function paged<T>(items: T[], page: number, total: number): Paged<T> {
  return { items, page, total, hasMore: page * PAGE_SIZE < total };
}
