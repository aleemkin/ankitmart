import { act, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import type { Address, Order } from "#shared";
import { useDeleteAccount } from "@/features/shop/account/queries.ts";
import { cart } from "@/features/shop/cart/cart.ts";
import { forgetUnansweredOrder } from "@/features/shop/checkout/submit-order.ts";
import { deliveryLocation } from "@/features/shop/location/location.ts";
import { OFFLINE } from "@/lib/api.ts";
import { customerSession } from "@/lib/session.ts";
import { openPage, order, refusal } from "../render.tsx";
import {
  asha,
  evening,
  home,
  onions,
  openCheckout,
  placeButton,
  radio,
  slots,
  startCheckout,
} from "./checkout-setup.tsx";

const KEY = "11111111-1111-4111-8111-111111111111";
const NEXT_KEY = "22222222-2222-4222-8222-222222222222";
const BY_KEY = `GET /orders/by-key/${KEY}`;
const lost = () => {
  throw new TypeError("Failed to fetch");
};
const notFound = () => refusal(404, "NOT_FOUND", "Order not found");
/** What the checkout page sends unless something is changed, as the API saves it. */
const asSent: Order = { ...order, address: { ...order.address, line1: home.line1 } };
const MAYBE = /It may have gone through/;

beforeEach(() => {
  startCheckout();
  vi.restoreAllMocks();
  vi.spyOn(crypto, "randomUUID").mockReturnValueOnce(KEY).mockReturnValueOnce(NEXT_KEY);
});

/** Checkout with the slot of `asSent` as the only one. Answers can be changed while it's open. */
function open(first: () => Response, api: Record<string, unknown> = {}) {
  const answers: { order: () => Response; lookup: () => Response } = {
    order: first,
    lookup: lost,
  };
  const page = openCheckout({
    "GET /slots": slots(evening),
    "POST /orders": () => answers.order(),
    [BY_KEY]: () => answers.lookup(),
    ...api,
  });
  const orders = () =>
    page.sent.filter((s) => s.request === "POST /orders").map((s) => JSON.parse(s.body));
  return { ...page, answers, orders };
}
const saved = () => JSON.parse(localStorage.getItem("am_unanswered_order") ?? "null");
/** The customer comes back to the tab, so the page asks again. */
const returnToTab = () => act(() => void window.dispatchEvent(new Event("visibilitychange")));

test("without a clear answer, checkout says the order may exist and links to the orders", async () => {
  const { user } = open(lost);
  await user.click(await placeButton());
  expect(await screen.findAllByText(MAYBE)).toHaveLength(2); // by the bill, and at the button
  expect(cart.items()).toHaveLength(1);
  expect(saved()).toMatchObject({ key: KEY, userId: asha.id });
  await user.click(screen.getAllByRole("link", { name: "Your orders" })[0] as HTMLElement);
  expect(await screen.findByRole("heading", { name: "The orders" })).toBeTruthy();
});

test("after leaving checkout, a message says the order may exist", async () => {
  let fail = () => {};
  const { user } = open(lost, {
    "POST /orders": () =>
      new Promise((_, reject) => {
        fail = () => reject(new TypeError("Failed to fetch"));
      }),
  });
  await user.click(await placeButton());
  await user.click(screen.getByRole("button", { name: "Back" }));
  expect(screen.queryByText(/Checking whether/)).toBeNull(); // still on its way
  fail();
  await user.click(await screen.findByRole("button", { name: "Your orders" }));
  expect(await screen.findByRole("heading", { name: "The orders" })).toBeTruthy();
});

test("an order that went through all the same leaves the cart, with a way to open it", async () => {
  const { user, answers } = open(lost);
  await user.click(await placeButton());
  await screen.findAllByText(MAYBE);
  cart.add({ ...onions, variantId: "6b2a29014ea82c0bfb3e31ff", slug: "onions" }); // added since
  answers.lookup = () => Response.json(asSent);
  returnToTab();
  await user.click(await screen.findByRole("button", { name: "See order" }));
  expect(await screen.findByRole("heading", { name: "The order" })).toBeTruthy();
  expect(cart.items().map((i) => i.variantId)).toEqual(["6b2a29014ea82c0bfb3e31ff"]);
  expect(saved()).toBeNull();
  expect(screen.queryByText(MAYBE)).toBeNull();
});

test("an order that isn't there can be placed again, with the same key", async () => {
  const { user, answers, orders } = open(lost);
  answers.lookup = notFound;
  await user.click(await placeButton());
  expect(await screen.findAllByText(/doesn't seem to have been placed/)).toHaveLength(2);
  answers.order = () => Response.json(asSent, { status: 201 });
  await user.click(await placeButton());
  expect(await screen.findByRole("heading", { name: "The order" })).toBeTruthy();
  expect(orders().map((o) => o.idempotencyKey)).toEqual([KEY, KEY]);
  expect(saved()).toBeNull();
});

test("after coming back to checkout, a changed order keeps the key, and the earlier one is explained", async () => {
  const mom: Address = {
    ...home,
    id: "6b2a29014ea82c0bfb3e31d3",
    label: "Mom",
    line1: "9 Mint Road",
  };
  const { user, answers, orders } = open(lost, { "GET /addresses": { items: [home, mom] } });
  await user.click(await placeButton());
  await screen.findAllByText(MAYBE);
  await user.click(screen.getByRole("button", { name: "Back" }));
  await user.click(await screen.findByRole("link", { name: "Checkout" }));
  await placeButton();
  await user.click(radio(/Mom/));
  await user.click(radio(/Pay on delivery/));
  answers.order = () => Response.json(asSent, { status: 201 });
  await user.click(await placeButton("Place order · ₹302"));
  expect(
    await screen.findByText(
      "Your earlier order went through, so we didn't place another one. It goes to 12 Marine Drive, to be paid by UPI. To change it, cancel it and order again.",
    ),
  ).toBeTruthy();
  expect(await screen.findByRole("heading", { name: "The order" })).toBeTruthy();
  expect(orders()).toMatchObject([
    { idempotencyKey: KEY, addressId: home.id, paymentMethod: "upi" },
    { idempotencyKey: KEY, addressId: mom.id, paymentMethod: "cod" },
  ]);
});

test("the same order again just opens it", async () => {
  const { user, answers } = open(lost);
  await user.click(await placeButton());
  await screen.findAllByText(MAYBE);
  answers.order = () => Response.json(asSent, { status: 201 });
  await user.click(await placeButton());
  expect(await screen.findByRole("heading", { name: "The order" })).toBeTruthy();
  expect(screen.queryByText(/Your earlier order went through/)).toBeNull();
  expect(screen.queryByText(MAYBE)).toBeNull();
});

test.each(["cancelled", "delivered"] as const)(
  "trying again when the first order is %s places a new one",
  async (status) => {
    const { user, answers, orders } = open(lost);
    await user.click(await placeButton());
    await screen.findAllByText(MAYBE);
    answers.order = () => {
      answers.order = () => Response.json(asSent, { status: 201 });
      return Response.json({ ...asSent, status }, { status: 201 });
    };
    await user.click(await placeButton());
    expect(await screen.findByRole("heading", { name: "The order" })).toBeTruthy();
    expect(orders().map((o) => o.idempotencyKey)).toEqual([KEY, KEY, NEXT_KEY]);
  },
);

test("a busy API on the second try says nothing about the first", async () => {
  const { user, answers } = open(lost);
  await user.click(await placeButton());
  await screen.findAllByText(MAYBE);
  answers.order = () => refusal(429, "RATE_LIMITED", "Too many tries. Please wait a minute.");
  await user.click(await placeButton());
  expect(await screen.findByText(/Too many tries/)).toBeTruthy();
  expect(saved()).toMatchObject({ key: KEY });
});

/** What an earlier visit left in the browser. */
function leaveUnanswered(sentAt: number) {
  localStorage.setItem(
    "am_unanswered_order",
    JSON.stringify({ key: KEY, userId: asha.id, sentAt }),
  );
  window.dispatchEvent(new StorageEvent("storage", { key: "am_unanswered_order" }));
}

test("an order that never arrived isn't mentioned any more once the cart is empty", async () => {
  const { user, answers } = open(lost);
  answers.lookup = notFound;
  await user.click(await placeButton());
  expect(await screen.findAllByText(/doesn't seem to have been placed/)).toHaveLength(2);
  await user.click(screen.getByRole("button", { name: "Back" }));
  expect(await screen.findByText(/doesn't seem to have been placed/)).toBeTruthy();
  act(() => cart.clear());
  expect(screen.queryByText(/doesn't seem to have been placed/)).toBeNull();
  expect(saved()).toMatchObject({ key: KEY }); // it may still arrive
});

test("an order that isn't there a day later is forgotten", async () => {
  leaveUnanswered(Date.now() - 25 * 60 * 60_000);
  open(lost).answers.lookup = notFound;
  await placeButton();
  await waitFor(() => expect(saved()).toBeNull());
  expect(screen.queryByText(/doesn't seem to have been placed/)).toBeNull();
});

function DeleteAccount() {
  const { mutate } = useDeleteAccount();
  return (
    <button type="button" onClick={() => mutate()}>
      Delete account
    </button>
  );
}

test("a deleted account leaves no order, choice or address behind in the browser", async () => {
  leaveUnanswered(Date.now());
  deliveryLocation.set({ pincode: "400001", area: "Fort", addressId: home.id });
  sessionStorage.setItem("am_address_draft", JSON.stringify({ userId: asha.id }));
  const { user } = openPage("/", [{ path: "/", Component: DeleteAccount }], {
    "DELETE /me": { ok: true },
  });
  await user.click(await screen.findByRole("button", { name: "Delete account" }));
  await waitFor(() => expect(customerSession.status).toBe("out"));
  expect(saved()).toBeNull();
  expect(sessionStorage.getItem("am_address_draft")).toBeNull();
  expect(deliveryLocation.get()).toEqual({ pincode: "400001", area: "Fort" });
});

test("a clear refusal means there is no order", async () => {
  const { user, answers } = open(lost);
  await user.click(await placeButton());
  await screen.findAllByText(MAYBE);
  answers.order = () => refusal(409, "OUT_OF_STOCK", "Onions (1 kg) is out of stock.");
  await user.click(await placeButton());
  expect(await screen.findByText("Onions (1 kg) is out of stock.")).toBeTruthy();
  expect(saved()).toBeNull();
  expect(screen.queryByText(MAYBE)).toBeNull();
});

test("offline, it says the order wasn't sent; with an earlier try open, it doesn't", async () => {
  const { user, answers, orders } = open(lost);
  const button = await placeButton();
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  await user.click(button);
  expect(await screen.findByText(/You're offline, so your order wasn't sent/)).toBeTruthy();
  expect(saved()).toBeNull();
  expect(screen.queryByText(MAYBE)).toBeNull();

  // The browser says "offline" by mistake: the order goes out all the same.
  answers.order = () => Response.json(asSent, { status: 201 });
  await user.click(await placeButton());
  expect(await screen.findByRole("heading", { name: "The order" })).toBeTruthy();
  expect(orders()).toHaveLength(2);
  expect(screen.queryByText(OFFLINE)).toBeNull();
});

test("somebody else's unanswered order is neither shown nor sent again", async () => {
  const { user } = open(lost);
  await user.click(await placeButton());
  await screen.findAllByText(MAYBE);
  forgetUnansweredOrder(asha.id);
  expect(saved()).toMatchObject({ key: KEY });
  forgetUnansweredOrder("6b2a29014ea82c0bfb3e31b9");
  expect(saved()).toBeNull();
  await waitFor(() => expect(screen.queryByText(MAYBE)).toBeNull());
  expect(customerSession.status).toBe("in");
});
