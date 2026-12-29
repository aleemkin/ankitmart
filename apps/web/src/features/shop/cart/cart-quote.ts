import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import type { CartLine, CartQuote, DeliveryType, QuoteBlocker } from "#shared";
import { formatPaise } from "#shared";
import { deliveryLocation } from "../location/location.ts";
import { type CartItem, cart } from "./cart.ts";
import { useQuote } from "./queries.ts";

const quoteBody = (pincode: string, deliveryType: DeliveryType, items: CartItem[]) => ({
  pincode,
  deliveryType,
  items: items.map(({ productId, variantId, qty }) => ({ productId, variantId, qty })),
});

/** Asks the API what the cart really costs, for a pincode and delivery type. */
export function useCartQuote(pincode: string | undefined, deliveryType: DeliveryType = "slot") {
  const items = cart.use();
  const body = useMemo(
    () => (pincode && items.length > 0 ? quoteBody(pincode, deliveryType, items) : null),
    [pincode, deliveryType, items],
  );
  const quote = useQuote(body);
  useSavePrices(quote);
  return { items, quote };
}

/**
 * When the shop opens with a cart from an earlier visit: its prices may have changed since, and
 * the cart bar and the header show them. Problems wait for the cart page, and a failure is silent.
 */
export function useOpeningPriceCheck() {
  const [body] = useState(() => {
    const pincode = deliveryLocation.get()?.pincode;
    const items = cart.items();
    return pincode && items.length > 0 ? quoteBody(pincode, "slot", items) : null;
  });
  useSavePrices(useQuote(body));
}

/** The cart bar and the header add up the saved prices, so keep those the same as the bill. */
function useSavePrices({
  data,
  isPlaceholderData,
  isFetching,
  isError,
}: ReturnType<typeof useQuote>) {
  useEffect(() => {
    // After a failed refresh, the data is old: another answer may have saved newer prices.
    if (!data || isPlaceholderData || isFetching || isError) return;
    // A line that's no longer sold can come back with a price of 0.
    if (cart.updatePrices(data.lines.filter((line) => line.problem !== "unavailable"))) {
      toast.info("Some prices have changed since you added these items.", { id: "prices" });
    }
  }, [data, isPlaceholderData, isFetching, isError]);
}

/** No item can be ordered, so the fees alone would be the total. Prices are always above ₹0. */
export const nothingToOrder = (quote: CartQuote) => quote.subtotal === 0;

/**
 * What's wrong with a line at the quantity it has now. Once that is no more than the stock, "too
 * many" is over, even before the API's next answer.
 */
export const lineProblem = (line: CartLine, qty: number) =>
  line.problem === "not_enough_stock" && qty <= line.stock ? null : line.problem;

/** The same, in words. */
export function lineProblemText(line: CartLine, qty: number, pincode: string): string | null {
  switch (lineProblem(line, qty)) {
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
      return "The shop is closed right now, so we can't take new orders. Your cart is saved.";
    case "pincode_not_served":
      return `We're not delivering to ${pincode} right now. ${elsewhere}`;
    case "items_need_attention":
      return "Some items can't be ordered as they are. Please change or remove them.";
    case "express_unavailable":
      return "Express delivery isn't available right now. Please choose a slot.";
    case "below_min_order":
      return `Add ${formatPaise(quote.minOrderValue - quote.subtotal)} more to order. The minimum order is ${formatPaise(quote.minOrderValue)}.`;
  }
}
