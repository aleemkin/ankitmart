import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Customer, CustomerPage, Settings, UpdateSettingsBody } from "#shared";
import { adminApi } from "@/lib/api.ts";
import { usePagedQuery } from "@/lib/query.ts";
import { adminKeys, useRefresh } from "../queries.ts";

export const useCustomers = (q: string) =>
  usePagedQuery(adminKeys.customers(q), (page) =>
    adminApi.get<CustomerPage>("/admin/customers", { q, page }),
  );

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

/** `quiet` is for the form, which shows errors next to its fields. */
export function useSaveSettings({ quiet = false } = {}) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (patch: UpdateSettingsBody) => adminApi.patch<Settings>("/admin/settings", patch),
    meta: { quiet },
    onSuccess: (settings) => {
      client.setQueryData(adminKeys.settings, settings);
      // The shop's own copy too, in case the admin is also browsing it.
      void client.invalidateQueries({ queryKey: ["settings"] });
    },
  });
}
