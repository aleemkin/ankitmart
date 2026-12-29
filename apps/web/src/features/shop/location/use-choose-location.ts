import { useRef, useState } from "react";
import { toast } from "sonner";
import type { Address } from "#shared";
import { problemOf } from "@/lib/api.ts";
import { currentPosition } from "@/lib/geolocation.ts";
import { deliveryLocation } from "./location.ts";
import { nearestArea } from "./nearest-area.ts";
import { checkPincode, useServedAreas } from "./queries.ts";

/** Setting the delivery location: by a pincode, a saved address, or the phone's position. */
export function useChooseLocation(onChosen: () => void) {
  const areas = useServedAreas();
  const [error, setError] = useState<string>();
  /** Why the chosen place can't be delivered to. */
  const [notServed, setNotServed] = useState<string>();
  const [checking, setChecking] = useState(false);
  const [detecting, setDetecting] = useState(false);

  // What the customer does next counts: an answer to anything before it (its number is lower)
  // comes too late, and must not change what they chose or closed.
  const lastRun = useRef(0);
  const startRun = () => {
    const run = ++lastRun.current;
    setDetecting(false);
    setChecking(false);
    return () => run === lastRun.current;
  };

  /**
   * `typed`: any pincode, which may never have been ours. `detected`: our guess from the phone's
   * position, so the customer is told so. `address`: the saved address they tapped.
   */
  const choose = async (
    pincode: string,
    { typed, detected, address }: { typed?: boolean; detected?: boolean; address?: Address } = {},
  ) => {
    const isLatest = startRun();
    setChecking(true);
    setError(undefined);
    try {
      const result = await checkPincode(pincode);
      if (!isLatest()) return;
      if (result.serviceable) {
        deliveryLocation.set({
          pincode,
          area: result.area ?? "",
          ...(address && { addressId: address.id }),
        });
        const place = result.area ? `${result.area}, ${pincode}` : pincode;
        toast.success(
          detected
            ? `Nearest area we deliver to: ${place}. Not yours? Change it at the top.`
            : `Delivering to ${address ? `${address.label}, ${address.line1}` : place}`,
        );
        onChosen();
        return;
      }
      setNotServed(
        typed
          ? `We don't deliver to ${pincode} yet`
          : `We're not delivering to ${pincode} right now`,
      );
    } catch (e) {
      if (!isLatest()) return;
      setError(problemOf(e).message);
    }
    setChecking(false);
  };

  /** Finds the phone's position and picks the nearest area the shop delivers to. */
  const detect = async () => {
    const isLatest = startRun();
    setDetecting(true);
    setError(undefined);
    try {
      const here = await currentPosition({ maximumAge: 60_000 });
      const served = (areas.data ?? (await areas.refetch()).data)?.items;
      if (!isLatest()) return;
      const nearest = served && nearestArea(here, served);
      if (nearest) return void choose(nearest.code, { detected: true });
      if (!served)
        setError("Couldn't load the areas we deliver to. Check your internet and try again.");
      else if (served.length === 0)
        setError("We're not delivering anywhere right now. Please check back later.");
      // Not "we don't deliver there": the area may just have no pin on the map yet.
      else
        setError(
          "We couldn't match your location to an area we deliver to. Search your area or pincode.",
        );
    } catch (e) {
      if (!isLatest()) return;
      setError(`${(e as Error).message} You can also search your area.`);
    }
    setDetecting(false);
  };

  return {
    choose,
    detect,
    /** Drops the answer to whatever is still being asked. */
    cancel: () => void startRun(),
    checking,
    detecting,
    error,
    setError,
    notServed,
    setNotServed,
  };
}
