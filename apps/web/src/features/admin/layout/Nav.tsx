import {
  CalendarClock,
  CreditCard,
  Image,
  LayoutGrid,
  ListOrdered,
  LogOut,
  MapPin,
  Package,
  RotateCcw,
  Settings,
  Truck,
  Users,
} from "lucide-react";
import { NavLink } from "react-router";
import { Button } from "@/components/ui/button.tsx";
import { cn } from "@/lib/utils.ts";
import { useAdminLogout } from "../queries.ts";

const NAV = [
  {
    group: "Orders",
    items: [
      { to: "/admin", label: "Today", icon: Truck, end: true },
      { to: "/admin/orders", label: "Orders", icon: ListOrdered },
      { to: "/admin/unsettled", label: "UPI payments", icon: CreditCard },
      { to: "/admin/refunds", label: "Refunds", icon: RotateCcw },
    ],
  },
  {
    group: "Catalog",
    items: [
      { to: "/admin/products", label: "Products", icon: Package },
      { to: "/admin/categories", label: "Categories", icon: LayoutGrid },
      { to: "/admin/pincodes", label: "Pincodes", icon: MapPin },
      { to: "/admin/banners", label: "Banners", icon: Image },
      { to: "/admin/slots", label: "Delivery slots", icon: CalendarClock },
    ],
  },
  {
    group: "Shop",
    items: [
      { to: "/admin/customers", label: "Customers", icon: Users },
      { to: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
];

export function NavList() {
  return (
    <nav aria-label="Admin" className="grid gap-4">
      {NAV.map((section) => (
        <div key={section.group} className="grid gap-0.5">
          <p className="px-3 pb-1 text-sm font-bold text-muted-foreground">{section.group}</p>
          {section.items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  "flex min-h-11 items-center gap-3 rounded-lg px-3 font-semibold transition-colors hover:bg-accent focus-ring",
                  isActive && "bg-secondary text-secondary-foreground",
                )
              }
            >
              <item.icon className="size-5" aria-hidden />
              {item.label}
            </NavLink>
          ))}
        </div>
      ))}
    </nav>
  );
}

export function LogoutButton() {
  const logout = useAdminLogout();
  return (
    <Button
      variant="outline"
      className="w-full"
      disabled={logout.isPending}
      onClick={() => logout.mutate()}
    >
      <LogOut className="size-4" aria-hidden />
      Log out
    </Button>
  );
}
