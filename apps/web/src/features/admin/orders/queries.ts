import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  AdminOrder,
  AdminOrderList,
  AdminOrderPage,
  AdminStatusBody,
  CollectedVia,
  OrderStatus,
} from "#shared";
import { adminApi } from "@/lib/api.ts";
import { adminKeys } from "../queries.ts";

export const useTodaysDeliveries = () =>
  useQuery({
    queryKey: adminKeys.today,
    queryFn: () => adminApi.get<AdminOrderList>("/admin/deliveries/today"),
    refetchInterval: 30_000,
  });

export function useAdminOrders(filter: {
  status?: OrderStatus | undefined;
  date?: string | undefined;
}) {
  return useInfiniteQuery({
    queryKey: adminKeys.orders(filter),
    queryFn: ({ pageParam }) =>
      adminApi.get<AdminOrderPage>("/admin/orders", { ...filter, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });
}

export const useAdminOrder = (id: string) =>
  useQuery({
    queryKey: adminKeys.order(id),
    queryFn: () => adminApi.get<AdminOrder>(`/admin/orders/${id}`),
  });

export const useRefunds = () =>
  useQuery({
    queryKey: adminKeys.refunds,
    queryFn: () => adminApi.get<AdminOrderList>("/admin/refunds"),
  });

/** Every order action returns the updated order; the lists refresh around it. */
function useOrderAction<T>(run: (vars: T) => Promise<AdminOrder>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: (order) => {
      client.setQueryData(adminKeys.order(order.id), order);
      void client.invalidateQueries({ queryKey: ["admin", "orders"] });
      void client.invalidateQueries({ queryKey: adminKeys.today });
      void client.invalidateQueries({ queryKey: adminKeys.refunds });
    },
  });
}

export const useSetOrderStatus = () =>
  useOrderAction(({ id, ...body }: AdminStatusBody & { id: string }) =>
    adminApi.patch<AdminOrder>(`/admin/orders/${id}/status`, body),
  );

export const useDeliverOrder = () =>
  useOrderAction(({ id, collectedVia }: { id: string; collectedVia?: CollectedVia | undefined }) =>
    adminApi.post<AdminOrder>(`/admin/orders/${id}/deliver`, collectedVia ? { collectedVia } : {}),
  );

export const useVerifyPayment = () =>
  useOrderAction((id: string) => adminApi.post<AdminOrder>(`/admin/orders/${id}/payment/verify`));

export const useRejectPayment = () =>
  useOrderAction((id: string) => adminApi.post<AdminOrder>(`/admin/orders/${id}/payment/reject`));

export const useMarkRefunded = () =>
  useOrderAction(({ id, note }: { id: string; note?: string | undefined }) =>
    adminApi.post<AdminOrder>(`/admin/orders/${id}/refund`, note ? { note } : {}),
  );
