import { ChevronRight, Home, LayoutGrid, Package, Search, ShoppingCart, User } from "lucide-react";
import { Link, NavLink } from "react-router";
import { formatPaise } from "#shared";
import { cart } from "../cart/cart.ts";

/**
 * Phones: what's in the cart, floating above the tabs on every page but the cart and checkout.
 * The total uses the prices the items were added at; the cart page shows the current ones.
 */
export function CartBar() {
  const items = cart.use();
  const count = items.reduce((sum, item) => sum + item.qty, 0);
  const total = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  return (
    <Link
      to="/cart"
      className="fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-20 flex h-14 items-center gap-3 rounded-[10px] bg-add px-3 text-white shadow-[0_10px_24px_-8px_rgba(29,43,36,0.45)] focus-ring md:hidden"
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

const TABS = [
  { to: "/", label: "Home", icon: Home, end: true },
  { to: "/categories", label: "Categories", icon: LayoutGrid },
  { to: "/search", label: "Search", icon: Search },
  { to: "/orders", label: "Orders", icon: Package },
  { to: "/account", label: "Account", icon: User },
];

/** Phones: the five tabs, with a mint pill behind the current one. */
export function BottomNav() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-5 px-1.5">
        {TABS.map((tab) => (
          <li key={tab.to}>
            <NavLink
              to={tab.to}
              end={tab.end}
              className="group flex h-[4.25rem] flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-semibold text-muted-foreground focus-visible:outline-none aria-[current=page]:text-secondary-foreground"
            >
              <span className="flex h-8 w-14 items-center justify-center rounded-full transition-colors group-hover:bg-muted group-focus-visible:ring-[3px] group-focus-visible:ring-ring/50 group-aria-[current=page]:bg-secondary">
                <tab.icon className="size-[1.35rem]" aria-hidden />
              </span>
              {tab.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
