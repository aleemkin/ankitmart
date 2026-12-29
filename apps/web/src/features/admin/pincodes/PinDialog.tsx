import { lazy, Suspense, useState } from "react";
import { toast } from "sonner";
import { distanceKm, type LatLng, NEAR_KM, type Pincode } from "#shared";
import { env } from "@/lib/env.ts";
import { useChanged } from "../form/unsaved.ts";
import { FormDialog } from "../ui.tsx";
import { useUpdatePincode } from "./queries.ts";

// The same free OpenStreetMap picker customers use for their address, loaded only when opened.
const AddressMap = lazy(() => import("@/components/address-map.tsx"));

/** The areas of one shop are closer together than this, in km. */
const FAR_KM = 15;

/**
 * What to ask before saving a pin that looks like a slip. Every address too far from it would be
 * refused, and the admin would only notice that no orders come from there.
 */
function doubtAbout(pin: LatLng, pincode: Pincode, pincodes: Pincode[]): string | undefined {
  const others = pincodes.flatMap((p) =>
    p.pin && p.code !== pincode.code ? [distanceKm(pin, p.pin)] : [],
  );
  const nearest = Math.min(...others);
  if (others.length > 0 && nearest > FAR_KM)
    return `This pin is ${Math.round(nearest)} km from your other areas. Save it anyway?`;
  const moved = pincode.pin ? distanceKm(pin, pincode.pin) : 0;
  if (moved > NEAR_KM)
    return `This is ${Math.round(moved)} km from where ${pincode.area} was pinned. Save it anyway?`;
}

/** Pins an area on the map: roughly its middle. */
export function PinDialog({
  pincode,
  pincodes,
  onClose,
}: {
  pincode: Pincode;
  pincodes: Pincode[];
  onClose: () => void;
}) {
  const update = useUpdatePincode();
  // Empty until the admin moves the map, so its starting point is never saved as the area's pin.
  const [pin, setPin] = useState<LatLng | undefined>(pincode.pin ?? undefined);
  const dirty = useChanged([pin]);
  const submit = () => {
    const doubt = pin && doubtAbout(pin, pincode, pincodes);
    if (doubt && !window.confirm(doubt)) return;
    update.mutate(
      { code: pincode.code, pin },
      {
        onSuccess: () => {
          toast.success(`${pincode.area} pinned on the map`);
          onClose();
        },
      },
    );
  };
  return (
    <FormDialog
      title={`Pin ${pincode.area} (${pincode.code})`}
      description={`Move the map until the pin is in the middle of the area, then save. Customers can only save addresses within ${NEAR_KM} km of it.`}
      saving={update.isPending}
      disabled={!pin}
      dirty={dirty}
      save="Save pin"
      onSubmit={submit}
      onClose={onClose}
      className="max-w-lg"
    >
      <Suspense fallback={<div className="h-72 animate-pulse rounded-xl bg-muted" />}>
        <AddressMap value={pin ?? env.mapCenter} onChange={setPin} />
      </Suspense>
    </FormDialog>
  );
}
