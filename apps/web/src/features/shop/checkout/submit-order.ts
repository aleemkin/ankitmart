import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import type { Address, Order, PlaceOrderBody } from "#shared";
import { problemOf } from "@/lib/api.ts";
import { storedValue } from "@/lib/stored.ts";
import { cart } from "../cart/cart.ts";
import { usePlaceOrder } from "../orders/queries.ts";
import { keys, useLoggedIn, useMe } from "../queries.ts";
import { forgetPicked } from "./choices.ts";
import { useOrderByKey } from "./queries.ts";

type NewOrder = Omit<PlaceOrderBody, "idempotencyKey">;

// ── The order without an answer ──────────────────────────────────────────────────────────────

/**
 * The last order sent that has no clear answer yet, so it may exist. Saved before it's sent, and
 * kept over a reload: the next try uses the same key, so the API can't place it twice.
 */
interface Unanswered {
  key: string;
  userId: string;
  sentAt: number;
}

const isUnanswered = (value: unknown): value is Unanswered | null =>
  value === null ||
  (typeof value === "object" &&
    typeof (value as Unanswered).key === "string" &&
    typeof (value as Unanswered).userId === "string" &&
    typeof (value as Unanswered).sentAt === "number");

const unanswered = storedValue<Unanswered | null>("am_unanswered_order", null, isUnanswered);

/** After this long, an order the API doesn't have isn't coming any more. */
const GIVE_UP = 24 * 60 * 60_000;

/** Orders on their way from this page: nothing to ask about yet. */
let sending = 0;

/**
 * Call it without `keepFor` on Log out and after the account is deleted, and with the customer's
 * id after a login: it's then kept only if it's theirs. A login that ended by itself must not
 * forget it, or the same customer could order twice after logging in again.
 */
export const forgetUnansweredOrder = (keepFor?: string) => {
  const saved = unanswered.get();
  if (saved && saved.userId !== keepFor) unanswered.set(null);
};

/** The message that an order may or may not exist, taken away once that's known. */
const UNCONFIRMED = "unconfirmed-order";

/** Takes an order that went through out of the cart. False if that was already done. */
function settle(key: string, order: Order): boolean {
  if (unanswered.get()?.key !== key) return false;
  unanswered.set(null);
  toast.dismiss(UNCONFIRMED);
  if (order.status !== "cancelled") {
    cart.removeOrdered(order.items);
    forgetPicked();
  }
  return true;
}

/**
 * Asks the API about the customer's unanswered order. If it went through, it's taken out of the
 * cart and they're told. Otherwise returns what to tell them, or undefined if there is none.
 */
export function useUnansweredOrder(): "checking" | "not-placed" | "unknown" | undefined {
  const navigate = useNavigate();
  const client = useQueryClient();
  const loggedIn = useLoggedIn();
  const userId = useMe().data?.id;
  const saved = unanswered.use();
  const waiting = loggedIn && sending === 0 && saved?.userId === userId ? saved : null;
  const cartIsEmpty = cart.use().length === 0;
  const query = useOrderByKey(waiting?.key, waiting?.sentAt, waiting !== null);
  const order = query.data;

  useEffect(() => {
    if (!waiting || order === undefined) return;
    toast.dismiss(UNCONFIRMED);
    if (!order) {
      if (Date.now() - waiting.sentAt > GIVE_UP) unanswered.set(null);
      return;
    }
    if (!settle(waiting.key, order)) return;
    void client.invalidateQueries({ queryKey: keys.orders });
    if (order.status === "cancelled") return; // the cart stays, to order again
    toast.success("Your order went through", {
      duration: 20_000,
      action: { label: "See order", onClick: () => navigate(`/orders/${order.id}`) },
    });
  }, [waiting, order, client, navigate]);

  if (!waiting || order) return undefined;
  if (order === null) return cartIsEmpty ? undefined : "not-placed";
  return query.errorUpdateCount > 0 ? "unknown" : "checking";
}

// ── Placing an order ─────────────────────────────────────────────────────────────────────────

/** Whether this order is the one just sent, and not an earlier one with other choices. */
function isWhatWasSent(order: Order, sent: NewOrder, to: Address): boolean {
  const { address, delivery, items, payment } = order;
  return (
    payment.method === sent.paymentMethod &&
    delivery.type === sent.delivery.type &&
    delivery.slot?.date === sent.delivery.date &&
    delivery.slot?.label === sent.delivery.slotLabel &&
    address.name === to.name &&
    address.phone === to.phone &&
    address.line1 === to.line1 &&
    (address.landmark ?? "") === (to.landmark ?? "") &&
    address.pincode === to.pincode &&
    items.length === sent.items.length &&
    sent.items.every((s) => items.some((i) => i.variantId === s.variantId && i.qty === s.qty))
  );
}

const earlierOrderText = ({ address, payment, canCancel }: Order) =>
  "Your earlier order went through, so we didn't place another one. " +
  `It goes to ${address.line1}, to be paid ${payment.method === "upi" ? "by UPI" : "on delivery"}.` +
  (canCancel ? " To change it, cancel it and order again." : "");

/**
 * Places the order and says how it went, also when the customer has left checkout meanwhile: the
 * request carries on, and they must know whether there is an order.
 */
export function useSubmitOrder(userId: string | undefined, onDeliveryRefused: () => void) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const placeOrder = usePlaceOrder();
  const onPage = useRef(false);
  useEffect(() => {
    onPage.current = true;
    return () => {
      onPage.current = false;
    };
  }, []);

  const submit = (order: NewOrder, to: Address) => {
    if (!userId) return;
    const saved = unanswered.get();
    // An earlier try may have gone through. With its key, the API returns that order, or places
    // this one if there is none: also when the customer has changed something since.
    if (saved?.userId === userId) send(order, to, userId, saved.key, true);
    else send(order, to, userId, crypto.randomUUID(), false);
  };

  const send = (order: NewOrder, to: Address, user: string, key: string, retry: boolean) => {
    const offline = !navigator.onLine;
    sending++;
    unanswered.set({ key, userId: user, sentAt: Date.now() });
    void placeOrder.mutateAsync({ ...order, idempotencyKey: key }).then(
      (placed) => {
        sending--;
        // The earlier try did go through, and that order is over by now: this is a new one. If
        // it's still open, it's the order they're waiting for, so it must not be placed twice.
        if (retry && (placed.status === "cancelled" || placed.status === "delivered")) {
          send(order, to, user, crypto.randomUUID(), false);
          return;
        }
        onPlaced(placed, key, !retry || isWhatWasSent(placed, order, to));
      },
      (error) => {
        sending--;
        onFailed(error, { key, userId: user, sentAt: Date.now() }, retry, offline);
      },
    );
  };

  const onPlaced = (order: Order, key: string, asSent: boolean) => {
    settle(key, order);
    const open = () => navigate(`/orders/${order.id}`);
    if (!asSent) {
      toast.warning(earlierOrderText(order), {
        duration: 20_000,
        ...(!onPage.current && { action: { label: "See order", onClick: open } }),
      });
      if (onPage.current) navigate(`/orders/${order.id}`, { replace: true });
    } else if (onPage.current) {
      navigate(`/orders/${order.id}`, { replace: true, state: { placed: true } });
    } else {
      toast.success("Your order is placed. You can see it in Your orders.");
    }
  };

  const onFailed = (error: unknown, tried: Unanswered, retry: boolean, offline: boolean) => {
    const problem = problemOf(error);
    // Show what changed: stock and prices, delivery times and fees, the shop's switches, or an
    // address deleted on another device.
    for (const queryKey of [["quote"], keys.slots, keys.settings, keys.addresses]) {
      void client.invalidateQueries({ queryKey });
    }
    // No answer, or one from a proxy: the API may have saved the order all the same.
    const noAnswer = problem.status === 0 || problem.status >= 502;
    // These come before the API looks for the earlier try, so they say nothing about it.
    const saysNothing = retry && [401, 429, 500].includes(problem.status);
    // Nothing left the phone. Only known afterwards: some browsers say "offline" by mistake.
    const neverSent = problem.status === 0 && offline && !retry;

    if ((noAnswer || saysNothing) && !neverSent) {
      unanswered.set(tried);
      void client.invalidateQueries({ queryKey: keys.orders });
      // Checkout itself shows <UnansweredOrder>, which goes on asking.
      if (!onPage.current) {
        toast.error(
          "We couldn't confirm your order. It may have gone through, so please check Your orders before trying again.",
          {
            id: UNCONFIRMED,
            duration: 20_000,
            action: { label: "Your orders", onClick: () => navigate("/orders") },
          },
        );
      } else if (saysNothing) toast.error(problem.message);
      return;
    }

    unanswered.set(null);
    if (neverSent) {
      toast.error(
        "You're offline, so your order wasn't sent. Connect to the internet, then tap Place order again.",
      );
      return;
    }
    if (!onPage.current) {
      toast.error(`Your order wasn't placed. ${problem.message}`);
      return;
    }
    toast.error(problem.message);
    if (problem.code === "SLOT_UNAVAILABLE" || problem.code === "EXPRESS_UNAVAILABLE") {
      onDeliveryRefused();
    }
  };

  return { submit, isPending: placeOrder.isPending, isSuccess: placeOrder.isSuccess };
}
