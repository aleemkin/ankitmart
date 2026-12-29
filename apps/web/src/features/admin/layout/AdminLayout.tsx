import { CalendarClock, ExternalLink, type LucideIcon, Menu, Store } from "lucide-react";
import { type ComponentProps, type ReactNode, useEffect, useState } from "react";
import { Link, Navigate, Outlet, ScrollRestoration, useLocation } from "react-router";
import { Brand } from "@/components/brand.tsx";
import { LoadError, PageSpinner } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet.tsx";
import { OFFLINE } from "@/lib/api.ts";
import { adminSession } from "@/lib/session.ts";
import { useSessionStatus } from "@/lib/session-hooks.ts";
import { useAdminSettings } from "../settings/queries.ts";
import { useAdminSlots } from "../slots/queries.ts";
import { LogoutButton, NavList } from "./Nav.tsx";
import { Notifications } from "./Notifications.tsx";

export function RequireAdmin() {
  const status = useSessionStatus(adminSession);
  const { pathname, search } = useLocation();
  useEffect(() => {
    void adminSession.restore();
  }, []);
  if (status === "checking") return <PageSpinner />;
  if (status === "unreachable") {
    return <LoadError error={new Error(OFFLINE)} onRetry={() => void adminSession.refresh()} />;
  }
  if (status === "out") {
    // The login page comes back here, to the order that was open or the link that was followed.
    return <Navigate to="/admin/login" replace state={{ next: pathname + search }} />;
  }
  return <Outlet />;
}

function ViewShop(props: Pick<ComponentProps<typeof Button>, "variant" | "size" | "className">) {
  return (
    <Button {...props} asChild>
      <a href="/" target="_blank" rel="noreferrer">
        <ExternalLink className="size-4" aria-hidden />
        View shop
      </a>
    </Button>
  );
}

/** On every page while nobody can order, with a link to the page where that can be changed. */
function CantOrderBar({
  to,
  icon: Icon,
  children,
}: {
  to: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <Link
      to={to}
      className="flex items-center gap-2 bg-warning px-4 py-2 text-sm font-semibold text-warning-foreground"
    >
      <Icon className="size-4 shrink-0" aria-hidden />
      {children}
    </Link>
  );
}

export function AdminLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { key, pathname } = useLocation();
  const settings = useAdminSettings().data;
  const slots = useAdminSlots().data;
  // The Delivery slots page says so itself.
  const noDeliveryTimes =
    settings &&
    slots &&
    !settings.expressEnabled &&
    !slots.items.some((slot) => slot.isActive) &&
    pathname !== "/admin/slots";

  // biome-ignore lint/correctness/useExhaustiveDependencies: every link followed gets a new key, even to the page that's already open
  useEffect(() => setMenuOpen(false), [key]);

  return (
    <div data-admin className="flex min-h-dvh flex-col bg-muted">
      <header className="sticky top-0 z-30 border-b bg-card">
        <div className="flex h-14 items-center gap-1 px-2 lg:px-4">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label="Menu"
            onClick={() => setMenuOpen(true)}
          >
            <Menu className="size-5" />
          </Button>
          <Link to="/admin" aria-label="Admin home" className="rounded-lg px-1 focus-ring">
            <Brand tone="dark" label="Admin" markClassName="h-8" />
          </Link>
          <div className="ml-auto flex items-center gap-1">
            <ViewShop variant="ghost" size="sm" className="hidden sm:inline-flex" />
            <Notifications />
          </div>
        </div>
      </header>

      <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[15rem_1fr]">
        {/*
          The sidebar stays put while the page scrolls: pinned under the header (3.5rem plus its
          1px border) and exactly as tall as the rest of the screen. If the menu doesn't fit, as in
          a short window, it scrolls inside its own panel.
        */}
        <aside className="sticky top-[calc(3.5rem+1px)] hidden h-[calc(100dvh-3.5rem-1px)] flex-col gap-4 self-start overflow-y-auto overscroll-contain border-r bg-card p-4 lg:flex">
          <NavList />
          <div className="mt-auto">
            <LogoutButton />
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {settings && !settings.storeOpen ? (
            <CantOrderBar to="/admin/settings" icon={Store}>
              The shop is closed. Customers can't place orders. Tap to change.
            </CantOrderBar>
          ) : (
            noDeliveryTimes && (
              <CantOrderBar to="/admin/slots" icon={CalendarClock}>
                Customers can't order: no delivery slot is on, and Express is off. Tap to change.
              </CantOrderBar>
            )
          )}
          {/* Room at the end of a page on phones: the app has its Close button in that corner. */}
          <main className="flex-1 bg-muted pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-6">
            <Outlet />
          </main>
        </div>
      </div>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-72 gap-0 p-0">
          <SheetHeader className="border-b px-4 py-3">
            <SheetTitle asChild>
              <div>
                <Brand tone="dark" label="Admin" markClassName="h-8" />
              </div>
            </SheetTitle>
          </SheetHeader>
          <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
            <NavList />
            <div className="mt-auto grid gap-2">
              <ViewShop variant="outline" className="sm:hidden" />
              <LogoutButton />
            </div>
          </div>
        </SheetContent>
      </Sheet>
      <ScrollRestoration />
    </div>
  );
}
