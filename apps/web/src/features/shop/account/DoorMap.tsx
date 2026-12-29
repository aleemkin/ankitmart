import { type ComponentProps, useCallback, useEffect, useState } from "react";
import type AddressMap from "@/components/address-map.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";

/**
 * The map on the address form, downloaded when the form opens. If that fails, only the map says
 * so and can be tried again: what's typed in the form stays.
 */
export function DoorMap(props: ComponentProps<typeof AddressMap>) {
  const [Loaded, setLoaded] = useState<typeof AddressMap>();
  const [failures, setFailures] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    import("@/components/address-map.tsx")
      .then((module) => setLoaded(() => module.default))
      .catch(() => setFailures((n) => n + 1))
      .finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  if (Loaded) return <Loaded {...props} />;
  if (loading) return <Skeleton className="h-64 rounded-xl md:h-80" />;
  return (
    <div
      role="alert"
      className="flex h-64 flex-col items-center justify-center gap-3 rounded-xl border bg-muted px-6 text-center text-sm font-medium md:h-80"
    >
      Couldn't load the map. Check your internet.
      {/* The piece can also be gone because the website was updated since. */}
      {failures > 1 && " If it keeps failing, reload the page."}
      <Button type="button" size="sm" variant="outline" onClick={load}>
        Try again
      </Button>
    </div>
  );
}
