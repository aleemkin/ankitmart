import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { OPEN_STATUSES, type Order, type OrderPage, type PlaceOrderBody } from "#shared";
import { api } from "@/lib/api.ts";
import { usePagedQuery } from "@/lib/query.ts";
import { keys } from "../queries.ts";

export const useOrders = () =>
  usePagedQuery(keys.orders, (page) => api.get<OrderPage>("/orders", { page }));

export function useOrder(id: string) {
  return useQuery({
    queryKey: keys.order(id),
    queryFn: () => api.get<Order>(`/orders/${id}`),
    // Keep the status fresh while the order is on its way.
    refetchInterval: ({ state }) =>
      state.data && OPEN_STATUSES.includes(state.data.status) ? 30_000 : false,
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
