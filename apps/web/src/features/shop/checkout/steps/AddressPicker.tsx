import { Home, MapPinPlus } from "lucide-react";
import { Link } from "react-router";
import type { Address } from "#shared";
import { EmptyState } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Choice } from "./Step.tsx";

export function AddressPicker({
  addresses,
  value,
  onChange,
}: {
  addresses: Address[];
  value: string | undefined;
  onChange: (id: string) => void;
}) {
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
              {a.name} · {a.phone.replace(/^\+91/, "")}
              <br />
              {a.line1}
              {a.landmark ? `, ${a.landmark}` : ""} – {a.pincode}
            </>
          }
        />
      ))}
      {addLink}
    </div>
  );
}
