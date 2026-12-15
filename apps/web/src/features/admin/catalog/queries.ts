import { useMutation, useQuery } from "@tanstack/react-query";
import type { Category, CategoryInput, CategoryList, UploadKind, UploadResult } from "#shared";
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
