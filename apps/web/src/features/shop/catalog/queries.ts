import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import type { BannerList, CategoryList, Product, ProductPage } from "#shared";
import { api } from "@/lib/api.ts";
import { deliveryLocation } from "../location/location.ts";
import { keys } from "../queries.ts";

export const useCategories = () =>
  useQuery({
    queryKey: keys.categories,
    queryFn: () => api.get<CategoryList>("/categories"),
    staleTime: 5 * 60_000,
  });

export const useBanners = () =>
  useQuery({
    queryKey: keys.banners,
    queryFn: () => api.get<BannerList>("/banners"),
    staleTime: 5 * 60_000,
  });

/** Products, 20 at a time, for the customer's pincode (or all, without one). */
export function useProducts(filter: { category?: string; q?: string }, enabled = true) {
  const location = deliveryLocation.use();
  const full = {
    ...filter,
    ...(location && { pincode: location.pincode }),
  };
  return useInfiniteQuery({
    queryKey: keys.products(full),
    queryFn: ({ pageParam }) => api.get<ProductPage>("/products", { ...full, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useProduct(slug: string) {
  const location = deliveryLocation.use();
  return useQuery({
    queryKey: keys.product(slug, location?.pincode),
    queryFn: () => api.get<Product>(`/products/${slug}`, { pincode: location?.pincode }),
  });
}
