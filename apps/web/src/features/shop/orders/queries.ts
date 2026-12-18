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

/** Every change to an order returns it as it is now. */
function useOrderUpdate<T>(run: (vars: T) => Promise<Order>, quiet = false) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    meta: { quiet },
    onSuccess: (order) => {
      client.setQueryData(keys.order(order.id), order);
      void client.invalidateQueries({ queryKey: keys.orders, exact: true });
    },
  });
}

export const usePlaceOrder = () =>
  useOrderUpdate((body: PlaceOrderBody) => api.post<Order>("/orders", body), true);

export const useCancelOrder = (id: string) =>
  useOrderUpdate((reason: string | undefined) =>
    api.post<Order>(`/orders/${id}/cancel`, reason ? { reason } : {}),
  );

export const useSubmitPayment = (id: string) =>
  useOrderUpdate((utr: string) => api.post<Order>(`/orders/${id}/payment`, { utr }), true);
