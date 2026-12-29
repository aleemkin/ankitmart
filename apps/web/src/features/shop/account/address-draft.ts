import { useEffect, useRef } from "react";
import { customerSession } from "@/lib/session.ts";
import type { FormIn } from "./AddressLabel.tsx";

const KEY = "am_address_draft";

/** What was typed in the address form when the login ended, for the same customer to go on with. */
interface Draft {
  userId: string;
  /** The address being edited; none for a new one. */
  addressId?: string;
  values: FormIn;
  pinPlaced: boolean;
}

// Log out in another tab counts here too.
customerSession.subscribe(() => {
  if (customerSession.loggedOut) forgetAddressDraft();
});

/** Saves what `typed` returns if the login ends, such as with Save: the page then closes at once. */
export function useKeepDraft(typed: () => Draft | undefined): void {
  const latest = useRef(typed);
  latest.current = typed;
  useEffect(
    () => () => {
      const { status, loggedOut } = customerSession;
      const draft = status === "out" && !loggedOut && latest.current();
      if (!draft) return;
      try {
        sessionStorage.setItem(KEY, JSON.stringify(draft));
      } catch {
        // Storage full or blocked: they type it again.
      }
    },
    [],
  );
}

function readDraft(): Draft | undefined {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "null") ?? undefined;
  } catch {
    return undefined;
  }
}

/** What this customer typed for this address (or a new one) before the login ended. */
export function addressDraft(userId: string | undefined, addressId: string | undefined) {
  const draft = readDraft();
  return userId && draft?.userId === userId && draft.addressId === addressId ? draft : undefined;
}

/** On Log out; and after a login with the customer's id, which keeps it if it's theirs. */
export function forgetAddressDraft(keepFor?: string): void {
  if (readDraft()?.userId === keepFor) return;
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Without storage there's nothing to remove.
  }
}
