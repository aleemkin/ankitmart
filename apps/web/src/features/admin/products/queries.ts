import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AdminProduct,
  AdminProductPage,
  ProductInput,
  StockAdjustBody,
  StockResult,
} from "#shared";
import { adminApi } from "@/lib/api.ts";
import { usePagedQuery } from "@/lib/query.ts";
import { adminKeys, saveTo, useRefresh } from "../queries.ts";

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
    mutationFn: (input: ProductInput) => saveTo<AdminProduct>("/admin/products", id, input),
    meta: { quiet: true },
    onSuccess: (product) => {
      client.setQueryData(adminKeys.product(product.id), product);
      void refresh(adminKeys.allProducts);
    },
  });
}

export function useAdjustStock(productId: string) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ variantId, ...body }: StockAdjustBody & { variantId: string }) =>
      adminApi.post<StockResult>(`/admin/products/${productId}/variants/${variantId}/stock`, body),
    onSuccess: () => void refresh(adminKeys.product(productId), adminKeys.allProducts),
  });
}
