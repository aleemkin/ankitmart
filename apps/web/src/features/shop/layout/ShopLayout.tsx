import { useEffect } from "react";
import { Outlet, ScrollRestoration, useLocation } from "react-router";
import { LocationDialog } from "../location/LocationDialog.tsx";
import { deliveryLocation } from "../location/location.ts";
import { BottomNav } from "./BottomBars.tsx";
import { Footer } from "./Footer.tsx";
import { Header } from "./Header.tsx";
import { isBrowsePage } from "./page-kinds.ts";

export function ShopLayout() {
  const { pathname } = useLocation();
  const location = deliveryLocation.use();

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
      <Header browsing={isBrowsePage(pathname)} />
      <main id="main" tabIndex={-1} className="flex-1 pb-24 outline-none md:pb-0">
        <Outlet />
      </main>
      <Footer />
      <BottomNav />
      <LocationDialog required={!location} />
      <ScrollRestoration />
    </div>
  );
}
