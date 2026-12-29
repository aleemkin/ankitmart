import { Home, MapPinPlus, TriangleAlert } from "lucide-react";
import { Link } from "react-router";
import type { Address } from "#shared";
import { EmptyState, Notice } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { formatAddress, formatPhone } from "@/lib/format.ts";
import { useServedAreas } from "../../location/queries.ts";
import type { AddressMissing } from "../choices.ts";
import { Choice } from "./Step.tsx";

/** After the customer moved to an area where they have no address. */
export const chooseInArea = (area: string | undefined) =>
  area ? `Choose or add an address in ${area}.` : "Choose or add a delivery address.";

export function AddressPicker({
  addresses,
  value,
  missing,
  area,
  onChange,
}: {
  addresses: Address[];
  value: string | undefined;
  /** Why none is chosen, if they have to choose again. */
  missing: AddressMissing | undefined;
  /** The area they shop in. */
  area: string | undefined;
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
      {missing && (
        <Notice tone="warning" icon={TriangleAlert}>
          {missing === "deleted"
            ? "The address you chose was deleted. Please choose another one."
            : chooseInArea(area)}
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
