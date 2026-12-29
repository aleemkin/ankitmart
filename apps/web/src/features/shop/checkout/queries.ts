import { useQuery } from "@tanstack/react-query";
import type { Order } from "#shared";
import { api, problemOf } from "@/lib/api.ts";
import { refreshOnReturn } from "../queries.ts";

/**
 * The order sent with this idempotency key, or null if the API has none. Asked again until the
 * caller is done with it: a slow request can still arrive. `sentAt` keeps the answers for an
 * earlier try apart.
 */
export const useOrderByKey = (key = "", sentAt = 0, enabled = true) =>
  useQuery({
    queryKey: ["order-by-key", key, sentAt],
    queryFn: () =>
      api.get<Order>(`/orders/by-key/${key}`).catch((error) => {
        if (problemOf(error).status === 404) return null;
        throw error;
      }),
    enabled,
    retry: false,
    refetchInterval: 15_000,
    ...refreshOnReturn,
    staleTime: 0,
    gcTime: 0,
  });
