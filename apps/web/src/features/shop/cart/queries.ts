import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { CartQuote, CartQuoteBody } from "#shared";
import { api } from "@/lib/api.ts";
import { keys } from "../queries.ts";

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
