import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import type { AdminOrder, AdminOrderPage, OrderStatus } from "#shared";
import { adminApi } from "@/lib/api.ts";
import { adminKeys } from "../queries.ts";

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
