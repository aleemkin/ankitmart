import { ChevronRight, ShoppingCart } from "lucide-react";
import { Link } from "react-router";
import { formatPaise } from "#shared";
import { cart } from "../cart/cart.ts";

/**
 * Phones: what's in the cart, floating at the bottom of the screen while shopping.
 * The total uses the prices the items were added at; the cart page shows the current ones.
 */
export function CartBar() {
  const items = cart.use();
  const count = items.reduce((sum, item) => sum + item.qty, 0);
  const total = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  return (
    <Link
      to="/cart"
      className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-20 flex h-14 items-center gap-3 rounded-[10px] bg-add px-3 text-white shadow-[0_10px_24px_-8px_rgba(29,43,36,0.45)] focus-ring md:hidden"
    >
      <span className="flex size-9 items-center justify-center rounded-[8px] bg-white/15">
        <ShoppingCart key={count} className="cart-bump size-5" aria-hidden />
      </span>
      <span className="tabular leading-tight">
        <span className="block text-xs font-semibold">
          {count} {count === 1 ? "item" : "items"}
        </span>
        <span className="block font-bold">{formatPaise(total)}</span>
      </span>
      <span className="ml-auto flex items-center gap-0.5 font-bold">
        View cart
        <ChevronRight className="size-5" aria-hidden />
      </span>
    </Link>
  );
}
