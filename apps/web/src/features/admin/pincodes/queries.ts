import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreatePincodeBody, Pincode, PincodeList, UpdatePincodeBody } from "#shared";
import { adminApi } from "@/lib/api.ts";
import { adminKeys, useRefresh } from "../queries.ts";

export const useAdminPincodes = () =>
  useQuery({
    queryKey: adminKeys.pincodes,
    queryFn: () => adminApi.get<PincodeList>("/admin/pincodes"),
  });

export function useCreatePincode() {
  const client = useQueryClient();
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (body: CreatePincodeBody) => adminApi.post<Pincode>("/admin/pincodes", body),
    meta: { quiet: true },
    onSuccess: () => {
      // It may be in every product now. A product form fills in once, when it opens, so one opened
      // from an old copy would take the pincode out again when saved.
      client.removeQueries({ queryKey: ["admin", "product"] });
      return refresh(adminKeys.pincodes, adminKeys.allProducts);
    },
  });
}

export function useUpdatePincode() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ code, ...body }: UpdatePincodeBody & { code: string }) =>
      adminApi.patch<Pincode>(`/admin/pincodes/${code}`, body),
    onSuccess: () => refresh(adminKeys.pincodes),
  });
}
