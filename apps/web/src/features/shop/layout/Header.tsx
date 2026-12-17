import { CircleUserRound, type Home, Package, User } from "lucide-react";
import { Link, NavLink } from "react-router";
import { Brand, BrandMark } from "@/components/brand.tsx";
import { cn } from "@/lib/utils.ts";
import { LocationButton } from "../location/LocationButton.tsx";
import { CartButton } from "./CartButton.tsx";
import { SearchBox } from "./SearchBox.tsx";

/**
 * The logo, where we deliver, search and the cart. On phones the search box sits on its own
 * row below, pinned while scrolling, and the cart and profile are bare icons.
 */
export function Header({ browsing }: { browsing: boolean }) {
  return (
    <>
      <header className="z-30 bg-background md:sticky md:top-0 md:border-b md:bg-background/95 md:backdrop-blur">
        {/* Wider than the page: the side gap is a quarter of the page's, so the bar spans the screen. */}
        <div className="flex h-16 items-center gap-3 px-[max(1rem,calc((100vw-72rem)/8))] md:h-20 md:gap-6">
          <Link
            to="/"
            aria-label="Ankitmart home"
            data-brand-link
            className="shrink-0 rounded-xl focus-ring"
          >
            <BrandMark className="h-9 sm:hidden" />
            <Brand tone="dark" markClassName="h-10" className="max-sm:hidden" />
          </Link>
          <LocationButton className="min-w-0 md:max-w-52 md:shrink-0 lg:max-w-64" />
          <SearchBox className="hidden min-w-0 flex-1 md:block" />
          <nav aria-label="Account" className="ml-auto flex items-center md:ml-0 md:gap-1">
            <HeaderLink to="/orders" icon={Package} label="Orders" />
            <HeaderLink to="/account" icon={User} label="Account" />
            <CartButton />
            {/* Phones: the profile icon opens the Account page, which also links Your orders. */}
            <NavLink
              to="/account"
              aria-label="Account"
              className="flex size-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-muted focus-ring aria-[current=page]:text-secondary-foreground md:hidden"
            >
              <CircleUserRound className="size-6" aria-hidden />
            </NavLink>
          </nav>
        </div>
      </header>
      {browsing && (
        <div className="sticky top-0 z-30 border-b border-border/70 bg-background/95 px-4 pt-1 pb-2.5 backdrop-blur md:hidden">
          <SearchBox />
        </div>
      )}
    </>
  );
}

function HeaderLink({ to, icon: Icon, label }: { to: string; icon: typeof Home; label: string }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          "hidden h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-colors hover:bg-muted focus-ring md:flex",
          isActive && "bg-secondary text-secondary-foreground",
        )
      }
    >
      <Icon className="size-5" aria-hidden />
      {/* Tablets show the icon only, so the header fits. */}
      <span className="max-lg:sr-only">{label}</span>
    </NavLink>
  );
}
