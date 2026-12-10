import { ShoppingCart } from "lucide-react";
import { Link } from "react-router";
import { formatPaise } from "#shared";
import { cn } from "@/lib/utils.ts";
import { cart } from "../cart/cart.ts";

/** The cart: a green tile with the count, and the total beside it on wide screens. */
export function CartButton() {
  const items = cart.use();
  const count = items.reduce((sum, item) => sum + item.qty, 0);
  const total = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const filled = count > 0;
  return (
    <Link
      to="/cart"
      aria-label={filled ? `Cart, ${count} ${count === 1 ? "item" : "items"}` : "Cart"}
      className={cn(
        "relative ml-1 flex h-12 min-w-12 items-center justify-center gap-2 rounded-[8px] px-3 transition-colors focus-ring md:min-w-[7.5rem] md:px-3.5",
        filled
          ? "bg-add text-white hover:bg-add/90"
          : "border border-hairline bg-card text-ink hover:border-add/50",
      )}
    >
      {/* Re-mounting on each change replays a small bump, so adding something is felt here too. */}
      <ShoppingCart key={count} className="cart-bump size-5 shrink-0" aria-hidden />
      {filled ? (
        <>
          <span className="tabular absolute -top-1.5 -right-1.5 min-w-5 rounded-full border-2 border-add bg-white px-1 text-center text-[11px] leading-4 font-bold text-add md:hidden">
            {count}
          </span>
          <span className="tabular hidden text-left text-[0.8125rem] leading-tight font-bold md:block">
            {count} {count === 1 ? "item" : "items"}
            <span className="block">{formatPaise(total)}</span>
          </span>
        </>
      ) : (
        <span className="hidden text-sm font-bold md:block">My Cart</span>
      )}
    </Link>
  );
}
