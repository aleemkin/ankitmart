import { type QueryClient, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { OPEN_STATUSES, type Order, type OrderPage, type PlaceOrderBody } from "#shared";
import { api, problemOf } from "@/lib/api.ts";
import { usePagedQuery } from "@/lib/query.ts";
import { keys, refreshOnReturn } from "../queries.ts";

/** The shop still has something to do: deliver it, check the payment, or send the refund. */
const isWaiting = ({ status, payment }: Order) =>
  OPEN_STATUSES.includes(status) ||
  payment.status === "submitted" ||
  payment.refund?.status === "pending";
const CHECK_EVERY = 30_000;
/** The list and the page of an order must not show different states, so opening one loads it. */
const alwaysFresh = { ...refreshOnReturn, refetchOnMount: "always" } as const;

export const useOrders = () =>
  usePagedQuery(keys.orders, (page) => api.get<OrderPage>("/orders", { page }), {
    ...alwaysFresh,
    refetchInterval: (orders) => orders.some(isWaiting) && CHECK_EVERY,
  });

export function useOrder(id: string) {
  return useQuery({
    queryKey: keys.order(id),
    queryFn: () => api.get<Order>(`/orders/${id}`),
    ...alwaysFresh,
    // Also after "not found": while they're on the phone, the shop may find the payment after all.
    refetchInterval: ({ state: { data } }) =>
      data && (isWaiting(data) || data.payment.status === "rejected") ? CHECK_EVERY : false,
  });
}

/** The order as it is after a change. */
function saveOrder(client: QueryClient, order: Order) {
  client.setQueryData(keys.order(order.id), order);
  void client.invalidateQueries({ queryKey: keys.orders, exact: true });
}

/** Every change to an order returns it as it is now. */
function useOrderUpdate<T>(run: (vars: T) => Promise<Order>, quiet = false) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    meta: { quiet },
    onSuccess: (order) => saveOrder(client, order),
    // Refused, often because the order changed meanwhile: show it as it is now.
    onError: () => void client.invalidateQueries({ queryKey: keys.orders }),
  });
}

export const usePlaceOrder = () =>
  useOrderUpdate((body: PlaceOrderBody) => api.post<Order>("/orders", body), true);

export const useCancelOrder = (id: string) =>
  useOrderUpdate((reason: string | undefined) =>
    api.post<Order>(`/orders/${id}/cancel`, reason ? { reason } : {}),
  );

/** The UTR is sent once, also after the order was cancelled: the payment is then sent back. */
export const canSendUtr = ({ payment }: Order) =>
  payment.method === "upi" && payment.status === "pending";

/** The form shows why a UTR was refused; if it's gone by then, a message does. */
export function useSubmitPayment(id: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (utr: string) => api.post<Order>(`/orders/${id}/payment`, { utr }),
    meta: { quiet: true },
    onSuccess: (order) => {
      saveOrder(client, order);
      toast.success("Thank you! We'll check your payment shortly.");
    },
    onError: async (error) => {
      const { status, message } = problemOf(error);
      const reloaded = client.invalidateQueries({ queryKey: keys.orders });
      if (status === 409) await reloaded; // it may have been paid at the door meanwhile
      const shown = client.getQueryCache().find<Order>({ queryKey: keys.order(id) });
      if (!shown?.isActive() || !shown.state.data || !canSendUtr(shown.state.data)) {
        toast.error(message);
      }
    },
  });
}
