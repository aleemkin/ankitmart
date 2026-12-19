import { ChevronRight, ShoppingCart } from "lucide-react";
import { Link } from "react-router";
import { formatPaise } from "#shared";
import { plural } from "@/lib/format.ts";
import { useCartTotals } from "../cart/cart.ts";

/** Phones: what's in the cart, floating at the bottom of the screen while shopping. */
export function CartBar() {
  const { count, total } = useCartTotals();
  return (
    <Link
      to="/cart"
      className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-20 flex h-14 items-center gap-3 rounded-[10px] bg-add px-3 text-white shadow-[0_10px_24px_-8px_rgba(29,43,36,0.45)] focus-ring md:hidden"
    >
      <span className="flex size-9 items-center justify-center rounded-[8px] bg-white/15">
        <ShoppingCart key={count} className="cart-bump size-5" aria-hidden />
      </span>
      <span className="tabular leading-tight">
        <span className="block text-xs font-semibold">{plural(count, "item")}</span>
        <span className="block font-bold">{formatPaise(total)}</span>
      </span>
      <span className="ml-auto flex items-center gap-0.5 font-bold">
        View cart
        <ChevronRight className="size-5" aria-hidden />
      </span>
    </Link>
  );
}
