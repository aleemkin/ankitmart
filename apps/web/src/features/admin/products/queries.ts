import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AdminProduct,
  AdminProductPage,
  ProductInput,
  StockAdjustBody,
  StockResult,
} from "#shared";
import { adminApi, problemOf } from "@/lib/api.ts";
import { usePagedQuery } from "@/lib/query.ts";
import { adminKeys, saveTo, useRefresh } from "../queries.ts";
import { isSaved } from "./form/form-values.ts";

export const useAdminProducts = (filter: { q?: string; categoryId?: string }) =>
  usePagedQuery(adminKeys.products(filter), (page) =>
    adminApi.get<AdminProductPage>("/admin/products", { ...filter, page }),
  );

export const useAdminProduct = (id: string | undefined) =>
  useQuery({
    queryKey: adminKeys.product(id ?? ""),
    queryFn: () => adminApi.get<AdminProduct>(`/admin/products/${id}`),
    enabled: Boolean(id),
  });

export function useSaveProduct(id: string | undefined) {
  const client = useQueryClient();
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async (input: ProductInput) => {
      try {
        return await saveTo<AdminProduct>("/admin/products", id, input);
      } catch (error) {
        if (!id || problemOf(error).code !== "CONFLICT") throw error;
        // "It has changed": perhaps by this form, on a try whose answer got lost.
        const now = await adminApi.get<AdminProduct>(`/admin/products/${id}`);
        if (isSaved(input, now)) return now;
        throw error;
      }
    },
    meta: { quiet: true },
    onSuccess: (product) => client.setQueryData(adminKeys.product(product.id), product),
    onSettled: () => void refresh(adminKeys.allProducts),
  });
}

export function useAdjustStock(productId: string) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ variantId, ...body }: StockAdjustBody & { variantId: string }) =>
      adminApi.post<StockResult>(`/admin/products/${productId}/variants/${variantId}/stock`, body),
    // After an error too: it may have worked although the answer got lost.
    onSettled: () => void refresh(adminKeys.product(productId), adminKeys.allProducts),
  });
}
