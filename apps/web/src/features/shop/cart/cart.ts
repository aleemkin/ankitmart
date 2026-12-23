import type { CartLine } from "#shared";
import { storedValue } from "@/lib/stored.ts";

/** One line of the cart, kept in this browser until the order is placed. */
export interface CartItem {
  productId: string;
  variantId: string;
  qty: number;
  // What the customer saw when adding it, so the cart shows at once. The cart page and checkout
  // get the real prices and stock from POST /cart/quote, and save the new prices here.
  slug: string;
  name: string;
  variantLabel: string;
  price: number;
  mrp: number;
  image: string | null;
}

export const MAX_QTY = 50;

const isCart = (value: unknown): value is CartItem[] =>
  Array.isArray(value) &&
  value.every(
    (item) =>
      typeof item === "object" &&
      item !== null &&
      typeof item.productId === "string" &&
      typeof item.variantId === "string" &&
      Number.isInteger(item.qty) &&
      item.qty > 0,
  );

const store = storedValue<CartItem[]>("am_cart", [], isCart);

const clamp = (qty: number) => Math.max(0, Math.min(MAX_QTY, Math.floor(qty)));

export const cart = {
  items: store.get,
  use: store.use,

  add(item: Omit<CartItem, "qty">, qty = 1): void {
    store.set((items) => {
      const existing = items.find((i) => i.variantId === item.variantId);
      if (existing) {
        return items.map((i) =>
          i.variantId === item.variantId ? { ...i, ...item, qty: clamp(i.qty + qty) } : i,
        );
      }
      return [...items, { ...item, qty: clamp(qty) }];
    });
  },

  /** Sets the quantity of a line; 0 removes it. */
  setQty(variantId: string, qty: number): void {
    const next = clamp(qty);
    store.set((items) =>
      next === 0
        ? items.filter((i) => i.variantId !== variantId)
        : items.map((i) => (i.variantId === variantId ? { ...i, qty: next } : i)),
    );
  },

  remove(variantId: string): void {
    store.set((items) => items.filter((i) => i.variantId !== variantId));
  },

  /** Saves the prices the API has now. Returns true if any price was different. */
  updatePrices(lines: Pick<CartLine, "variantId" | "price" | "mrp">[]): boolean {
    const latest = new Map(lines.map((line) => [line.variantId, line]));
    let priceChanged = false;
    let changed = false;
    const items = store.get().map((item) => {
      const line = latest.get(item.variantId);
      if (!line || (line.price === item.price && line.mrp === item.mrp)) return item;
      changed = true;
      if (line.price !== item.price) priceChanged = true;
      return { ...item, price: line.price, mrp: line.mrp };
    });
    if (changed) store.set(items);
    return priceChanged;
  },

  /** Takes out what was ordered. Anything added while the order was being sent stays. */
  removeOrdered(ordered: Pick<CartItem, "variantId" | "qty">[]): void {
    const taken = new Map(ordered.map((o) => [o.variantId, o.qty]));
    store.set((items) =>
      items
        .map((i) => ({ ...i, qty: i.qty - (taken.get(i.variantId) ?? 0) }))
        .filter((i) => i.qty > 0),
    );
  },

  clear(): void {
    store.set([]);
  },
};

/** How many of this product size are in the cart. */
export function useCartQty(variantId: string | undefined): number {
  const items = cart.use();
  return variantId ? (items.find((i) => i.variantId === variantId)?.qty ?? 0) : 0;
}

/** Units in the cart and what they cost, at the last prices this browser got. */
export function useCartTotals(): { count: number; total: number } {
  const items = cart.use();
  return {
    count: items.reduce((sum, i) => sum + i.qty, 0),
    total: items.reduce((sum, i) => sum + i.price * i.qty, 0),
  };
}
