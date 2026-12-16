import { ListOrdered, Menu, Package, Truck } from "lucide-react";
import { NavLink, useLocation } from "react-router";
import { cn } from "@/lib/utils.ts";

export function MobileTabs({ onMore }: { onMore: () => void }) {
  const { pathname } = useLocation();
  const tabs = [
    { to: "/admin", label: "Today", icon: Truck, end: true },
    { to: "/admin/orders", label: "Orders", icon: ListOrdered },
    { to: "/admin/products", label: "Products", icon: Package },
  ];
  // Pages reached from the More menu (categories, pincodes, settings…) light up More.
  const inMore =
    pathname !== "/admin" &&
    !tabs.some((t) => !t.end && (pathname === t.to || pathname.startsWith(`${t.to}/`)));
  const tab =
    "group flex h-16 w-full flex-col items-center justify-center gap-0.5 text-xs font-semibold text-muted-foreground transition-colors focus-visible:outline-none";
  const pill =
    "flex h-7 w-14 items-center justify-center rounded-full transition-colors group-focus-visible:ring-[3px] group-focus-visible:ring-ring/50";
  return (
    <nav
      aria-label="Admin tabs"
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="grid grid-cols-4">
        {tabs.map((t) => (
          <li key={t.to}>
            <NavLink
              to={t.to}
              end={t.end}
              className={({ isActive }) => cn(tab, isActive && "text-primary")}
            >
              {({ isActive }) => (
                <>
                  <span className={cn(pill, isActive && "bg-secondary")}>
                    <t.icon className="size-5" aria-hidden />
                  </span>
                  {t.label}
                </>
              )}
            </NavLink>
          </li>
        ))}
        <li>
          <button
            type="button"
            onClick={onMore}
            aria-current={inMore ? "page" : undefined}
            className={cn(tab, inMore && "text-primary")}
          >
            <span className={cn(pill, inMore && "bg-secondary")}>
              <Menu className="size-5" aria-hidden />
            </span>
            More
          </button>
        </li>
      </ul>
    </nav>
  );
}
