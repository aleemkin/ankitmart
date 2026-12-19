import { ShoppingCart } from "lucide-react";
import { Link } from "react-router";
import { formatPaise } from "#shared";
import { plural } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";
import { useCartTotals } from "../cart/cart.ts";

/**
 * The cart. Phones: a bare icon with a count badge. Wide screens: a tile, green once something is
 * in it, with the count and total. The icon bumps each time the count changes.
 */
export function CartButton() {
  const { count, total } = useCartTotals();
  const filled = count > 0;
  return (
    <Link
      to="/cart"
      aria-label={filled ? `Cart, ${plural(count, "item")}` : "Cart"}
      className={cn(
        "relative flex size-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-muted focus-ring md:ml-1 md:h-12 md:w-auto md:min-w-[7.5rem] md:gap-2 md:rounded-[8px] md:px-3.5",
        filled
          ? "md:bg-add md:text-white md:hover:bg-add/90"
          : "md:border md:border-hairline md:bg-card md:hover:border-add/50",
      )}
    >
      {/* Re-mounting on each change replays a small bump, so adding something is felt here too. */}
      <ShoppingCart key={count} className="cart-bump size-6 shrink-0 md:size-5" aria-hidden />
      {filled ? (
        <>
          <span className="tabular absolute top-0.5 right-0 min-w-[1.125rem] rounded-full bg-add px-1 text-center text-[10px] leading-[1.125rem] font-bold text-white ring-2 ring-background md:hidden">
            {count}
          </span>
          <span className="tabular hidden text-left text-[0.8125rem] leading-tight font-bold md:block">
            {plural(count, "item")}
            <span className="block">{formatPaise(total)}</span>
          </span>
        </>
      ) : (
        <span className="hidden text-sm font-bold md:block">My Cart</span>
      )}
    </Link>
  );
}
