import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { UserSession } from "#shared";
import { customerSession } from "@/lib/session.ts";
import { forgetAddressDraft } from "../account/address-draft.ts";
import { forgetChoices } from "../checkout/choices.ts";
import { forgetUnansweredOrder } from "../checkout/submit-order.ts";
import { keys } from "../queries.ts";

/** After the API accepts the phone login. */
export function useStartSession() {
  const client = useQueryClient();
  return (session: UserSession) => {
    // What the last login left on purpose, kept only if it was this customer's.
    forgetUnansweredOrder(session.user.id);
    forgetAddressDraft(session.user.id);
    forgetChoices();
    customerSession.signIn(session);
    client.setQueryData(keys.me, session.user);
  };
}

/** The customer is done here: nothing of theirs stays in this browser. */
export function endLogin(): void {
  customerSession.clear(); // the saved answers go with it, see lib/query.ts
  forgetUnansweredOrder();
  forgetAddressDraft();
  forgetChoices();
}

export const useLogout = () =>
  // Logs out in this browser even if the request fails, such as when offline.
  useMutation({ mutationFn: () => customerSession.endOnServer(), onSuccess: endLogin });
