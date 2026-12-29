import type { Variant } from "#shared";
import { cart } from "../cart/cart.ts";

/** The size to start with: one that's in the cart, else the first in stock. */
export function firstSize(variants: Variant[]): Variant | undefined {
  const inCart = new Set(cart.items().map((item) => item.variantId));
  return variants.find((v) => inCart.has(v.id)) ?? variants.find((v) => v.stock > 0) ?? variants[0];
}
