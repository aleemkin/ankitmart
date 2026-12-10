// What every shop request shares: cache keys and shop settings.
// Each feature keeps its own requests in its own queries.ts; pages use those hooks, never `api` directly.

import { useQuery } from "@tanstack/react-query";
import type { CartQuoteBody, Settings } from "#shared";
import { api } from "@/lib/api.ts";

export const keys = {
  settings: ["settings"] as const,
  categories: ["categories"] as const,
  banners: ["banners"] as const,
  products: (filter: { pincode?: string; category?: string; q?: string }) =>
    ["products", filter] as const,
  product: (slug: string, pincode?: string) => ["product", slug, pincode] as const,
  quote: (body: CartQuoteBody) => ["quote", body] as const,
};

export const useSettings = () =>
  useQuery({
    queryKey: keys.settings,
    queryFn: () => api.get<Settings>("/settings/public"),
    staleTime: 60_000,
  });
