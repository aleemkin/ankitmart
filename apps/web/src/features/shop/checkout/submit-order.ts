import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import type { Order, PlaceOrderBody } from "#shared";
import { problemOf } from "@/lib/api.ts";
import { cart } from "../cart/cart.ts";
import { usePlaceOrder } from "../orders/queries.ts";
import { keys } from "../queries.ts";
import { forgetChoices } from "./choices.ts";

type NewOrder = Omit<PlaceOrderBody, "idempotencyKey">;

/** The last order sent that has no clear answer yet, so it may exist. */
let unanswered: { key: string; order: NewOrder } | undefined;

/** The message that an order may or may not exist, taken away once that's known. */
const UNCONFIRMED = "unconfirmed-order";

/** Whether both ask for the same thing. The total is only what the customer saw. */
const sameOrder = (a: NewOrder, b: NewOrder) =>
  JSON.stringify({ ...a, expectedTotal: 0 }) === JSON.stringify({ ...b, expectedTotal: 0 });

/**
 * Places the order and says how it went, also when the customer has left checkout meanwhile: the
 * request carries on, and they must know whether there is an order.
 */
export function useSubmitOrder(onDeliveryRefused: () => void) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const placeOrder = usePlaceOrder();
  // One key for this visit to checkout: sending the order again (after a dropped connection,
  // or a double tap) returns the same order instead of placing a second one.
  const [visitKey] = useState(() => crypto.randomUUID());
  const onPage = useRef(false);
  useEffect(() => {
    onPage.current = true;
    return () => {
      onPage.current = false;
    };
  }, []);

  const send = (order: NewOrder, idempotencyKey: string) => {
    unanswered = { key: idempotencyKey, order };
    void placeOrder
      .mutateAsync({ ...order, idempotencyKey })
      .then((placed) => onPlaced(placed, order), onFailed);
  };

  const onPlaced = (order: Order, sent: NewOrder) => {
    unanswered = undefined;
    toast.dismiss(UNCONFIRMED);
    // An earlier try did go through, and that order is over by now: this is a new one. If it's
    // still open, it's the order they're waiting for, so it must not be placed twice.
    if (order.status === "cancelled" || order.status === "delivered") {
      send(sent, crypto.randomUUID());
      return;
    }
    cart.removeOrdered(order.items);
    forgetChoices();
    if (onPage.current) {
      navigate(`/orders/${order.id}`, { replace: true, state: { placed: true } });
    } else {
      toast.success("Your order is placed. You can see it in Your orders.");
    }
  };

  const onFailed = (error: unknown) => {
    const problem = problemOf(error);
    // Show what changed: stock and prices, delivery times and fees, or the shop's switches.
    for (const queryKey of [["quote"], keys.slots, keys.settings]) {
      void client.invalidateQueries({ queryKey });
    }
    // No answer, or one from a proxy: the API may have saved the order all the same.
    if (problem.status === 0 || problem.status >= 502) {
      void client.invalidateQueries({ queryKey: keys.orders });
      toast.error(
        "We couldn't confirm your order. It may have gone through, so please check Your orders before trying again.",
        {
          id: UNCONFIRMED,
          duration: 20_000,
          action: { label: "Your orders", onClick: () => navigate("/orders") },
        },
      );
      return;
    }
    unanswered = undefined;
    if (!onPage.current) {
      toast.error(`Your order wasn't placed. ${problem.message}`);
      return;
    }
    toast.error(problem.message);
    if (problem.code === "SLOT_UNAVAILABLE" || problem.code === "EXPRESS_UNAVAILABLE") {
      onDeliveryRefused();
    }
  };

  return {
    // The promise settles even after the page is gone; callbacks given to mutate() don't run then.
    submit: (order: NewOrder) => {
      // The same order again after leaving checkout and coming back keeps its key too.
      send(order, unanswered && sameOrder(unanswered.order, order) ? unanswered.key : visitKey);
    },
    isPending: placeOrder.isPending,
    isSuccess: placeOrder.isSuccess,
  };
}
