import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { Customer, CustomerPage, Settings, UpdateSettingsBody } from "#shared";
import { adminApi } from "@/lib/api.ts";
import { adminKeys, useRefresh } from "../queries.ts";

export function useCustomers(q: string) {
  return useInfiniteQuery({
    queryKey: adminKeys.customers(q),
    queryFn: ({ pageParam }) =>
      adminApi.get<CustomerPage>("/admin/customers", { q, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
  });
}

export function useBlockCustomer() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, isBlocked }: { id: string; isBlocked: boolean }) =>
      adminApi.patch<Customer>(`/admin/customers/${id}`, { isBlocked }),
    onSuccess: () => refresh(["admin", "customers"]),
  });
}

export const useAdminSettings = () =>
  useQuery({
    queryKey: adminKeys.settings,
    queryFn: () => adminApi.get<Settings>("/admin/settings"),
  });

export function useSaveSettings() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (patch: UpdateSettingsBody) => adminApi.patch<Settings>("/admin/settings", patch),
    meta: { quiet: true },
    onSuccess: (settings) => {
      client.setQueryData(adminKeys.settings, settings);
      // The shop's own copy too, in case the admin is also browsing it.
      void client.invalidateQueries({ queryKey: ["settings"] });
    },
  });
}
