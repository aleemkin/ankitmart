// What every admin request shares: cache keys, refreshing, login and notifications.
// Each section keeps its own requests in its own queries.ts.

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AdminNotificationList, AdminSession } from "#shared";
import { adminApi } from "@/lib/api.ts";
import { adminSession } from "@/lib/session.ts";

export const adminKeys = {
  all: ["admin"] as const,
  today: ["admin", "today"] as const,
  orders: (filter: object) => ["admin", "orders", filter] as const,
  order: (id: string) => ["admin", "order", id] as const,
  refunds: ["admin", "refunds"] as const,
  unsettled: ["admin", "unsettled"] as const,
  notifications: ["admin", "notifications"] as const,
  allProducts: ["admin", "products"] as const,
  products: (filter: object) => ["admin", "products", filter] as const,
  product: (id: string) => ["admin", "product", id] as const,
  categories: ["admin", "categories"] as const,
  pincodes: ["admin", "pincodes"] as const,
  banners: ["admin", "banners"] as const,
  slots: ["admin", "slots"] as const,
  customers: (q: string) => ["admin", "customers", q] as const,
  settings: ["admin", "settings"] as const,
};

/** After any change, refresh what the admin sees (the lists are small). */
export function useRefresh() {
  const client = useQueryClient();
  return (...keys: (readonly unknown[])[]) =>
    Promise.all(keys.map((queryKey) => client.invalidateQueries({ queryKey })));
}

/** Adds an item, or saves the one with this id. */
export const saveTo = <T>(path: string, id: string | undefined, input: unknown) =>
  id ? adminApi.put<T>(`${path}/${id}`, input) : adminApi.post<T>(path, input);

/** `quiet` is for forms, which show the error themselves. */
export function useSaveItem<Input>(path: string, key: readonly string[], quiet: boolean) {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({ id, input }: { id: string | undefined; input: Input }) =>
      saveTo(path, id, input),
    meta: { quiet },
    // After an error too: it may be saved although the answer got lost.
    onSettled: () => refresh(key),
  });
}

export function useAdminLogin() {
  return useMutation({
    mutationFn: (body: { username: string; password: string }) =>
      adminApi.post<AdminSession>("/admin/auth/login", { ...body, client: "web" }),
    meta: { quiet: true },
    onSuccess: (session) => adminSession.signIn(session),
  });
}

export function useAdminLogout() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => adminApi.post("/admin/auth/logout", { client: "web" }),
    onSettled: () => {
      adminSession.clear();
      client.removeQueries({ queryKey: adminKeys.all });
    },
  });
}

export const useAdminNotifications = () =>
  useQuery({
    queryKey: adminKeys.notifications,
    queryFn: () => adminApi.get<AdminNotificationList>("/admin/notifications"),
    // The panel checks for new orders about every 30 seconds while it's open.
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
  });

export function useDismissNotification() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (id: string) => adminApi.delete(`/admin/notifications/${id}`),
    onSuccess: () => refresh(adminKeys.notifications),
  });
}

/** Removes the newest notice on screen and all older ones: a later one hasn't been seen yet. */
export function useRemoveNotifications() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (newestId: string) => adminApi.delete(`/admin/notifications?upTo=${newestId}`),
    onSuccess: () => refresh(adminKeys.notifications),
  });
}
