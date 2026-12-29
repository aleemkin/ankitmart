import { Store } from "lucide-react";
import { useEffect } from "react";
import { Outlet, ScrollRestoration, useLocation } from "react-router";
import { cn } from "@/lib/utils.ts";
import { useCartTotals } from "../cart/cart.ts";
import { useOpeningPriceCheck } from "../cart/cart-quote.ts";
import { LocationDialog } from "../location/LocationDialog.tsx";
import { deliveryLocation } from "../location/location.ts";
import { useForgetClosedArea } from "../location/queries.ts";
import { useSettings } from "../queries.ts";
import { CartBar } from "./BottomBars.tsx";
import { CategoryBar } from "./CategoryBar.tsx";
import { Footer } from "./Footer.tsx";
import { Header } from "./Header.tsx";
import { isBrowsePage, isCheckoutPage, isShoppingPage, needsLocation } from "./page-kinds.ts";

export function ShopLayout() {
  const settings = useSettings();
  const { pathname } = useLocation();
  const { count } = useCartTotals();
  const location = deliveryLocation.use();
  const shopping = needsLocation(pathname);
  useForgetClosedArea(shopping);
  useOpeningPriceCheck();
  const onProduct = pathname.startsWith("/p/");
  const onOrders = pathname === "/orders" || pathname.startsWith("/orders/");
  // Only while shopping: on forms, orders and the account page it would cover what's there.
  // Product pages show it themselves, in turn with their floating Add card.
  const showCartBar = count > 0 && isShoppingPage(pathname) && !onProduct;
  const footerOnPhones = !isCheckoutPage(pathname);

  // Screen readers: say the new page was opened, and start reading from its content.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs on purpose each time the page changes
  useEffect(() => {
    document.getElementById("main")?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-card focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      {/* Shown first, so nobody fills a cart without knowing orders are paused. */}
      {settings.data && !settings.data.storeOpen && (
        <div className="bg-warning text-warning-foreground">
          <p className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2 text-sm font-medium">
            <Store className="size-4 shrink-0" aria-hidden />
            {onOrders
              ? "The shop is closed for new orders right now. Orders you've already placed go on as planned."
              : "The shop is closed right now, so we can't take orders, even for tomorrow. You can still browse and fill your cart."}
          </p>
        </div>
      )}
      <Header browsing={isBrowsePage(pathname)} />
      <CategoryBar />
      <main
        id="main"
        tabIndex={-1}
        // The footer leaves room for the bars on phones; without it, the page has to.
        className={cn("flex-1 outline-none", !footerOnPhones && "max-md:pb-24")}
      >
        <Outlet />
      </main>
      {/* On phones the cart and checkout bars would cover it; those pages link it elsewhere. */}
      <Footer
        hideOnPhones={!footerOnPhones}
        className={cn(
          showCartBar && "max-md:pb-[calc(5rem+env(safe-area-inset-bottom))]",
          // Room for the floating Add card, with or without its line for the cart.
          onProduct &&
            (count > 0
              ? "max-md:pb-[calc(9.5rem+env(safe-area-inset-bottom))]"
              : "max-md:pb-[calc(6rem+env(safe-area-inset-bottom))]"),
        )}
      />
      {showCartBar && <CartBar />}
      <LocationDialog required={!location && shopping} />
      <ScrollRestoration />
    </div>
  );
}
