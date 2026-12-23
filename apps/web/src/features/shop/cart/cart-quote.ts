import { useEffect, useMemo } from "react";
import { toast } from "sonner";
import type { CartLine, CartQuote, DeliveryType, QuoteBlocker } from "#shared";
import { formatPaise } from "#shared";
import { cart } from "./cart.ts";
import { useQuote } from "./queries.ts";

/** Asks the API what the cart really costs, for a pincode and delivery type. */
export function useCartQuote(pincode: string | undefined, deliveryType: DeliveryType = "slot") {
  const items = cart.use();
  const body = useMemo(
    () =>
      pincode && items.length > 0
        ? {
            pincode,
            deliveryType,
            items: items.map(({ productId, variantId, qty }) => ({ productId, variantId, qty })),
          }
        : null,
    [pincode, deliveryType, items],
  );
  const quote = useQuote(body);

  // The cart bar and the header add up the saved prices, so keep those the same as the bill.
  const { data, isPlaceholderData, isFetching } = quote;
  useEffect(() => {
    if (!data || isPlaceholderData || isFetching) return;
    // A line that's no longer sold can come back with a price of 0.
    if (cart.updatePrices(data.lines.filter((line) => line.problem !== "unavailable"))) {
      toast.info("Some prices have changed since you added these items.", { id: "prices" });
    }
  }, [data, isPlaceholderData, isFetching]);

  return { items, quote };
}

/** What's wrong with a line, in words. */
export function lineProblemText(line: CartLine, pincode: string): string | null {
  switch (line.problem) {
    case "unavailable":
      return "No longer available";
    case "not_in_pincode":
      return `Not delivered to ${pincode}`;
    case "out_of_stock":
      return "Out of stock";
    case "not_enough_stock":
      return `Only ${line.stock} left`;
    default:
      return null;
  }
}

/** Why the cart can't be ordered yet, in words. `elsewhere` is how to pick another place. */
export function blockerText(
  blocker: QuoteBlocker,
  quote: CartQuote,
  pincode: string,
  elsewhere = "Choose another location.",
): string {
  switch (blocker) {
    case "store_closed":
      return "The shop is closed right now, so orders are paused. Your cart is saved.";
    case "pincode_not_served":
      return `We don't deliver to ${pincode} yet. ${elsewhere}`;
    case "items_need_attention":
      return "Some items can't be ordered as they are. Please change or remove them.";
    case "express_unavailable":
      return "Express delivery isn't available right now. Please choose a slot.";
    case "below_min_order":
      return `Add ${formatPaise(quote.minOrderValue - quote.subtotal)} more to order. The minimum order is ${formatPaise(quote.minOrderValue)}.`;
  }
}
