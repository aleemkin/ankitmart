import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Order, OrderPage, PlaceOrderBody } from "#shared";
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

export function usePlaceOrder() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: PlaceOrderBody) => api.post<Order>("/orders", body),
    meta: { quiet: true },
    onSuccess: (order) => {
      client.setQueryData(keys.order(order.id), order);
      client.invalidateQueries({ queryKey: keys.orders, exact: true });
    },
  });
}

function useOrderUpdate<T>(run: (vars: T) => Promise<Order>, quiet = false) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    meta: { quiet },
    onSuccess: (order) => {
      client.setQueryData(keys.order(order.id), order);
      client.invalidateQueries({ queryKey: keys.orders, exact: true });
    },
  });
}

export const useCancelOrder = (id: string) =>
  useOrderUpdate((reason: string | undefined) =>
    api.post<Order>(`/orders/${id}/cancel`, reason ? { reason } : {}),
  );

export const useSubmitPayment = (id: string) =>
  useOrderUpdate((utr: string) => api.post<Order>(`/orders/${id}/payment`, { utr }), true);
