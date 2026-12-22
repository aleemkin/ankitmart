// What every shop request shares: cache keys, shop settings and the logged-in customer.
// Each feature keeps its own requests in its own queries.ts; pages use those hooks, never `api` directly.

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CartQuoteBody, Me, Settings, UserSession } from "#shared";
import { api } from "@/lib/api.ts";
import { customerSession } from "@/lib/session.ts";
import { useSessionStatus } from "@/lib/session-hooks.ts";

export const keys = {
  settings: ["settings"] as const,
  categories: ["categories"] as const,
  banners: ["banners"] as const,
  slots: ["slots"] as const,
  products: (filter: { pincode?: string; category?: string; q?: string }) =>
    ["products", filter] as const,
  product: (slug: string, pincode?: string) => ["product", slug, pincode] as const,
  quote: (body: CartQuoteBody) => ["quote", body] as const,
  me: ["me"] as const,
  addresses: ["addresses"] as const,
  orders: ["orders"] as const,
  order: (id: string) => ["orders", id] as const,
  deletion: ["deletion"] as const,
};

/**
 * For what the admin can change: load it again whenever someone comes back to the tab, however
 * recent the copy is. The old copy stays on screen meanwhile.
 */
export const refreshOnReturn = { refetchOnWindowFocus: "always" } as const;

export const useSettings = () =>
  useQuery({
    queryKey: keys.settings,
    queryFn: () => api.get<Settings>("/settings/public"),
    staleTime: 60_000,
    ...refreshOnReturn,
  });

/** True once we know the customer is logged in. */
export function useLoggedIn(): boolean {
  return useSessionStatus(customerSession) === "in";
}

export function useMe() {
  const loggedIn = useLoggedIn();
  return useQuery({
    queryKey: keys.me,
    queryFn: () => api.get<Me>("/me"),
    enabled: loggedIn,
    staleTime: 5 * 60_000,
  });
}

/** After the API accepts the phone login. */
export function useStartSession() {
  const client = useQueryClient();
  return (session: UserSession) => {
    customerSession.signIn(session);
    client.setQueryData(keys.me, session.user);
  };
}

export function useLogout() {
  const client = useQueryClient();
  return useMutation({
    // Log out in this browser even if the request fails, such as when offline.
    networkMode: "always",
    mutationFn: () => api.post("/auth/logout", { client: "web" }).catch(() => {}),
    onSuccess: () => {
      customerSession.clear();
      client.removeQueries({ queryKey: keys.me });
      client.removeQueries({ queryKey: keys.addresses });
      client.removeQueries({ queryKey: keys.orders });
    },
  });
}
