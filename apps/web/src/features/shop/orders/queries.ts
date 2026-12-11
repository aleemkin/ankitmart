import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import type { Order, OrderPage } from "#shared";
import { api } from "@/lib/api.ts";
import { keys } from "../queries.ts";

export function useOrders() {
  return useInfiniteQuery({
    queryKey: keys.orders,
    queryFn: ({ pageParam }) => api.get<OrderPage>("/orders", { page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
  });
}

const OPEN_STATUSES = new Set(["placed", "confirmed", "packed", "out_for_delivery"]);

export function useOrder(id: string) {
  return useQuery({
    queryKey: keys.order(id),
    queryFn: () => api.get<Order>(`/orders/${id}`),
    // Keep the status fresh while the order is on its way.
    refetchInterval: (query) =>
      query.state.data && OPEN_STATUSES.has(query.state.data.status) ? 30_000 : false,
  });
}
