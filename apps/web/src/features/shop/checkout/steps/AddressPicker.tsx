import { Home, MapPinPlus, TriangleAlert } from "lucide-react";
import { Link } from "react-router";
import type { Address } from "#shared";
import { EmptyState, Notice } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { formatAddress, formatPhone } from "@/lib/format.ts";
import { useServedAreas } from "../../location/queries.ts";
import { Choice } from "./Step.tsx";

export function AddressPicker({
  addresses,
  value,
  gone,
  onChange,
}: {
  addresses: Address[];
  value: string | undefined;
  /** The chosen address was deleted, such as on another device, so they have to choose again. */
  gone: boolean;
  onChange: (id: string) => void;
}) {
  // Undefined until the list has loaded. Such an address can still be chosen: the API decides.
  const served = useServedAreas().data?.items;
  const addLink = (
    <Button variant="outline" asChild className="justify-start">
      <Link to="/account/addresses/new?next=/checkout">
        <MapPinPlus className="size-5" aria-hidden />
        Add a new address
      </Link>
    </Button>
  );
  if (addresses.length === 0) {
    return (
      <EmptyState
        compact
        icon={MapPinPlus}
        art="location"
        title="Where should we deliver?"
        action={addLink}
        className="rounded-xl border border-dashed"
      >
        Add your address, and pin it on the map so we find you easily.
      </EmptyState>
    );
  }
  return (
    <div className="grid gap-2" role="radiogroup" aria-label="Delivery address">
      {gone && (
        <Notice tone="warning" icon={TriangleAlert}>
          The address you chose was deleted. Please choose another one.
        </Notice>
      )}
      {addresses.map((a) => (
        <Choice
          key={a.id}
          name="address"
          checked={a.id === value}
          onSelect={() => onChange(a.id)}
          icon={<Home className="size-5" aria-hidden />}
          title={a.label}
          detail={
            <>
              {a.name} · {formatPhone(a.phone)}
              <br />
              {formatAddress(a)}
              {served && !served.some((area) => area.code === a.pincode) && (
                <span className="block font-semibold text-destructive">
                  We're not delivering here right now
                </span>
              )}
            </>
          }
        />
      ))}
      {addLink}
    </div>
  );
}
