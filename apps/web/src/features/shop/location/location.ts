import { useSyncExternalStore } from "react";
import { storedValue } from "@/lib/stored.ts";

/** Where the customer wants delivery: a pincode the shop delivers to. */
interface DeliveryLocation {
  pincode: string;
  area: string;
}

const isLocation = (value: unknown): value is DeliveryLocation | null =>
  value === null ||
  (typeof value === "object" &&
    typeof (value as DeliveryLocation).pincode === "string" &&
    /^[1-9]\d{5}$/.test((value as DeliveryLocation).pincode) &&
    typeof (value as DeliveryLocation).area === "string");

const store = storedValue<DeliveryLocation | null>("am_location", null, isLocation);

export const deliveryLocation = {
  get: store.get,
  set: (location: DeliveryLocation | null) => store.set(location),
  use: store.use,
};

// ── The "Set your location" dialog, which any button can open ───────────────────────────────

interface LocationPrompt {
  open: boolean;
  /** Why it opened, such as "Set your location to add items to your cart". */
  reason?: string;
}

let prompt: LocationPrompt = { open: false };
const listeners = new Set<() => void>();

const setPrompt = (next: LocationPrompt) => {
  prompt = next;
  for (const listener of listeners) listener();
};

export const locationPrompt = {
  open: (reason?: string) => setPrompt(reason ? { open: true, reason } : { open: true }),
  close: () => setPrompt({ open: false }),
  use: () =>
    useSyncExternalStore(
      (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      () => prompt,
      () => prompt,
    ),
};
