import { useMutation, useQuery } from "@tanstack/react-query";
import type {
  Category,
  CategoryInput,
  CategoryList,
  CreatePincodeBody,
  Pincode,
  PincodeList,
  UpdatePincodeBody,
  UploadKind,
  UploadResult,
} from "#shared";
import { adminApi } from "@/lib/api.ts";
import { adminKeys, useRefresh } from "../queries.ts";

export function useUpload() {
  return useMutation({
    mutationFn: ({ kind, file }: { kind: UploadKind; file: File }) => {
      const form = new FormData();
      form.set("file", file);
      return adminApi.upload<UploadResult>("/admin/uploads", form, { kind });
    },
  });
}

export const useAdminCategories = () =>
  useQuery({
    queryKey: adminKeys.categories,
    queryFn: () => adminApi.get<CategoryList>("/admin/categories"),
  });

export function useSaveCategory() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, input }: { id?: string | undefined; input: CategoryInput }) =>
      id
        ? adminApi.put<Category>(`/admin/categories/${id}`, input)
        : adminApi.post<Category>("/admin/categories", input),
    meta: { quiet: true },
    onSuccess: () => refresh(adminKeys.categories),
  });
}

export const useAdminPincodes = () =>
  useQuery({
    queryKey: adminKeys.pincodes,
    queryFn: () => adminApi.get<PincodeList>("/admin/pincodes"),
  });

export function useCreatePincode() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (body: CreatePincodeBody) => adminApi.post<Pincode>("/admin/pincodes", body),
    meta: { quiet: true },
    onSuccess: () => refresh(adminKeys.pincodes),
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
