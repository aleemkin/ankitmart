import { MapPin } from "lucide-react";
import { cn } from "@/lib/utils.ts";
import { deliveryLocation, locationPrompt } from "./location.ts";

/**
 * The header's location, set like Blinkit's: the area in bold, the pincode under it with a
 * small arrow. The location picker opens just below it on wide screens.
 */
export function LocationButton({ className }: { className?: string }) {
  const location = deliveryLocation.use();
  return (
    <button
      type="button"
      data-location-button
      onClick={() => locationPrompt.open()}
      className={cn(
        "flex min-h-11 min-w-0 items-center gap-2 rounded-lg px-1 text-left transition-colors hover:bg-muted focus-ring md:px-2",
        className,
      )}
    >
      <MapPin className="size-5 shrink-0 text-ink max-[359px]:hidden md:hidden" aria-hidden />
      <span className="min-w-0">
        <span className="block truncate text-[0.9375rem] leading-5 font-extrabold text-ink md:text-lg md:leading-6">
          {location ? `Delivering to ${location.area || location.pincode}` : "Set your location"}
        </span>
        <span className="flex min-w-0 items-center gap-1.5 text-[0.8125rem] leading-4 text-ink">
          <span className="truncate">
            {location ? `Pincode ${location.pincode}` : "Choose where we deliver"}
          </span>
          <svg viewBox="0 0 10 6" className="h-1.5 w-2.5 shrink-0 fill-current" aria-hidden>
            <path d="M0 0h10L5 6z" />
          </svg>
        </span>
      </span>
    </button>
  );
}
