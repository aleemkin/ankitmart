import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { CartQuote, CartQuoteBody, DeliveryOptions } from "#shared";
import { api } from "@/lib/api.ts";
import { keys, refreshOnReturn } from "../queries.ts";

export const useDeliveryOptions = () =>
  useQuery({
    queryKey: keys.slots,
    queryFn: () => api.get<DeliveryOptions>("/slots"),
    // Today's slots close as the day goes on.
    refetchInterval: 5 * 60_000,
    ...refreshOnReturn,
  });

/** False once we know that every delivery slot is switched off, so only Express may be left. */
export function useSlotsOn(): boolean {
  const days = useDeliveryOptions().data?.days;
  return !days || days.some((day) => day.slots.length > 0);
}

/** Real prices, stock and problems for the cart. */
export function useQuote(body: CartQuoteBody | null) {
  return useQuery({
    queryKey: keys.quote(body ?? { pincode: "", items: [] }),
    queryFn: () => api.post<CartQuote>("/cart/quote", body),
    enabled: body !== null && body.items.length > 0,
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
}
