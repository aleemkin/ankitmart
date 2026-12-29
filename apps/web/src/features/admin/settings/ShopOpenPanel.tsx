import { Store } from "lucide-react";
import { toast } from "sonner";
import type { Settings } from "#shared";
import { Panel } from "@/components/page.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { cn } from "@/lib/utils.ts";
import { useAdminSlots } from "../slots/queries.ts";
import { useSaveSettings } from "./queries.ts";

/** Opens and closes the shop. It saves at once: it's what the admin needs in a hurry. */
export function ShopOpenPanel({ settings }: { settings: Settings }) {
  const save = useSaveSettings();
  const slots = useAdminSlots().data;
  const open = settings.storeOpen;
  const noDelivery = slots && !slots.items.some((s) => s.isActive) && !settings.expressEnabled;

  const toggle = (storeOpen: boolean) =>
    save.mutate(
      { storeOpen },
      {
        onSuccess: () =>
          toast.success(
            storeOpen
              ? "The shop is open"
              : "The shop is closed for new orders. Orders already placed still need delivering.",
          ),
      },
    );

  return (
    <Panel className={cn((!open || noDelivery) && "border-warning-foreground/30 bg-warning")}>
      <div className="flex items-center justify-between gap-4">
        <Label htmlFor="store-open" className="flex items-start gap-3">
          <Store className="mt-0.5 size-6 shrink-0" aria-hidden />
          <span className="grid gap-0.5">
            <span className="text-lg font-semibold">
              {open ? "The shop is open" : "The shop is closed"}
            </span>
            <span className="text-sm font-normal text-muted-foreground">
              {!open
                ? "Customers can browse and fill their cart, but can't order. Orders already placed still need delivering."
                : noDelivery
                  ? "But no delivery slot is on, and Express is off, so nobody can order."
                  : "Customers can place orders."}
            </span>
          </span>
        </Label>
        <Switch
          id="store-open"
          checked={open}
          disabled={save.isPending}
          onCheckedChange={toggle}
          className="scale-125"
        />
      </div>
    </Panel>
  );
}
