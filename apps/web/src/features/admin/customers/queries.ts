import { useMutation } from "@tanstack/react-query";
import type { Customer, CustomerPage } from "#shared";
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
    // An order says whether its customer is blocked.
    onSuccess: () => refresh(["admin", "customers"], ["admin", "order"]),
  });
}
