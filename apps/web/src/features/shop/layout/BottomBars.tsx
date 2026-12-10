import { Home, LayoutGrid, Search } from "lucide-react";
import { NavLink } from "react-router";

const TABS = [
  { to: "/", label: "Home", icon: Home, end: true },
  { to: "/categories", label: "Categories", icon: LayoutGrid },
  { to: "/search", label: "Search", icon: Search },
];

/** Phones: the tabs, with a mint pill behind the current one. */
export function BottomNav() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-3 px-1.5">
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
