import { useQuery } from "@tanstack/react-query";
import type { BannerList, CategoryList, Product, ProductPage } from "#shared";
import { api } from "@/lib/api.ts";
import { usePagedQuery } from "@/lib/query.ts";
import { deliveryLocation } from "../location/location.ts";
import { keys, refreshOnReturn } from "../queries.ts";

export const useCategories = () =>
  useQuery({
    queryKey: keys.categories,
    queryFn: () => api.get<CategoryList>("/categories"),
    staleTime: 5 * 60_000,
    ...refreshOnReturn,
  });

export const useBanners = () =>
  useQuery({
    queryKey: keys.banners,
    queryFn: () => api.get<BannerList>("/banners"),
    staleTime: 5 * 60_000,
    ...refreshOnReturn,
  });

/** Products, 20 at a time, for the customer's pincode (or all, without one). */
export function useProducts(filter: { category?: string; q?: string }, enabled = true) {
  const location = deliveryLocation.use();
  const full = {
    ...filter,
    ...(location && { pincode: location.pincode }),
  };
  return usePagedQuery(
    keys.products(full),
    (page) => api.get<ProductPage>("/products", { ...full, page }),
    { enabled, ...refreshOnReturn },
  );
}

export function useProduct(slug: string) {
  const location = deliveryLocation.use();
  return useQuery({
    queryKey: keys.product(slug, location?.pincode),
    queryFn: () => api.get<Product>(`/products/${slug}`, { pincode: location?.pincode }),
    ...refreshOnReturn,
  });
}

/** The same product in any area, to tell "not sold here" from "gone". */
export const useProductAnywhere = (slug: string, enabled: boolean) =>
  useQuery({
    queryKey: keys.product(slug),
    queryFn: () => api.get<Product>(`/products/${slug}`),
    enabled,
  });
