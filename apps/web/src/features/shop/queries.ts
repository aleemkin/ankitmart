// What every shop request shares: cache keys, shop settings and the logged-in customer.
// Each feature keeps its own requests in its own queries.ts; pages use those hooks, never `api` directly.

import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { CartQuoteBody, Settings, UserSession } from "#shared";
import { api } from "@/lib/api.ts";
import { customerSession } from "@/lib/session.ts";

export const keys = {
  settings: ["settings"] as const,
  categories: ["categories"] as const,
  banners: ["banners"] as const,
  products: (filter: { pincode?: string; category?: string; q?: string }) =>
    ["products", filter] as const,
  product: (slug: string, pincode?: string) => ["product", slug, pincode] as const,
  quote: (body: CartQuoteBody) => ["quote", body] as const,
  me: ["me"] as const,
};

export const useSettings = () =>
  useQuery({
    queryKey: keys.settings,
    queryFn: () => api.get<Settings>("/settings/public"),
    staleTime: 60_000,
  });

/** After the API accepts the phone login. */
export function useStartSession() {
  const client = useQueryClient();
  return (session: UserSession) => {
    customerSession.signIn(session);
    client.setQueryData(keys.me, session.user);
  };
}
