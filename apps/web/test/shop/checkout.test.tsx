import { screen, waitFor } from "@testing-library/react";
import { Link } from "react-router";
import { beforeEach, expect, test } from "vitest";
import type { Address, CartQuote, DeliveryOptions, Order } from "#shared";
import { cart } from "@/features/shop/cart/cart.ts";
import { CheckoutPage } from "@/features/shop/checkout/CheckoutPage.tsx";
import { forgetChoices } from "@/features/shop/checkout/choices.ts";
import { deliveryLocation } from "@/features/shop/location/location.ts";
import { keys } from "@/features/shop/queries.ts";
import { queryClient } from "@/lib/query.ts";
import { customerSession } from "@/lib/session.ts";
import { openPage, order, refusal, settings } from "../render.tsx";

const [ordered] = order.items as [Order["items"][number]];
const { qty, ...onions } = ordered;

const quote: CartQuote = {
  lines: [{ ...onions, qty, stock: 9, problem: null }],
  subtotal: 28200,
  deliveryFee: 2000,
  expressFee: 0,
  total: 30200,
  minOrderValue: 9900,
  canOrder: true,
  blockers: [],
};
const morning = { id: "6b2a29014ea82c0bfb3e31c1", label: "7–9 AM", startTime: "07:00" };
const evening = { id: "6b2a29014ea82c0bfb3e31c2", label: "5–7 PM", startTime: "17:00" };
const slots = (...open: (typeof morning)[]): DeliveryOptions => ({
  days: [{ date: "2030-01-02", label: "Tomorrow", slots: open }],
  express: { enabled: true, fee: 3000 },
});
const home: Address = {
  id: "6b2a29014ea82c0bfb3e31d1",
  label: "Home",
  name: "Asha Rao",
  phone: "+919876543210",
  line1: "12 Marine Drive",
  pincode: "400001",
  location: { lat: 18.93, lng: 72.83 },
  isDefault: true,
};

beforeEach(() => {
  forgetChoices();
  customerSession.signIn({ accessToken: "token", expiresAt: "2030-01-01T00:00:00.000Z" });
  deliveryLocation.set({ pincode: "400001", area: "Fort" });
  cart.clear();
  cart.add({ ...onions, slug: "onions" }, qty);
});

const CartStub = () => (
  <>
    <h1>The cart</h1>
    <Link to="/checkout">Checkout</Link>
  </>
);

const open = (api: Record<string, unknown> = {}) =>
  openPage(
    "/checkout",
    [
      { path: "/checkout", Component: CheckoutPage },
      { path: "/cart", element: <CartStub /> },
      { path: "/orders", element: <h1>The orders</h1> },
      { path: "/orders/:id", element: <h1>The order</h1> },
      { path: "/account/addresses/new", element: <Link to="/checkout">Save address</Link> },
    ],
    {
      "GET /addresses": { items: [home] },
      "GET /slots": slots(morning, evening),
      "GET /settings/public": settings,
      "GET /pincodes": { items: [{ code: "400001", area: "Fort", pin: null }] },
      "POST /cart/quote": quote,
      "POST /orders": order,
      ...api,
    },
  );

/** The button in the bar on phones; the wide layout has the same one next to the bill. */
const placeButton = async (label: string | RegExp = "Place order · pay ₹302 by UPI") =>
  (await screen.findAllByRole("button", { name: label }))[0] as HTMLButtonElement;
const radio = (label: RegExp) => screen.getByRole("radio", { name: label }) as HTMLInputElement;

/** An answer to POST /orders that comes only when the test says so. */
function slowAnswer() {
  let answer: (response: Response) => void = () => {};
  const response = new Promise<Response>((resolve) => {
    answer = resolve;
  });
  return { api: { "POST /orders": () => response }, answer };
}

test("placing an order sends the total shown, empties the cart and opens the order", async () => {
  const { user, sent } = open();
  await user.click(await placeButton());
  expect(await screen.findByRole("heading", { name: "The order" })).toBeTruthy();
  expect(cart.items()).toEqual([]);
  const placed = sent.find((s) => s.request === "POST /orders");
  expect(JSON.parse(placed?.body ?? "")).toMatchObject({
    addressId: home.id,
    expectedTotal: 30200,
  });
});

test("an order placed after leaving checkout empties the cart and says so", async () => {
  const slow = slowAnswer();
  const { user } = open(slow.api);
  await user.click(await placeButton());
  await user.click(screen.getByRole("button", { name: "Back" }));
  expect(await screen.findByRole("heading", { name: "The cart" })).toBeTruthy();
  expect(cart.items()).toHaveLength(1);

  slow.answer(Response.json(order, { status: 201 }));
  expect(await screen.findByText(/Your order is placed. You can see it in/)).toBeTruthy();
  expect(cart.items()).toEqual([]);
  expect(screen.getByRole("heading", { name: "The cart" })).toBeTruthy();
});

test("an order refused after leaving checkout says so, and the cart stays", async () => {
  const slow = slowAnswer();
  const { user } = open(slow.api);
  await user.click(await placeButton());
  await user.click(screen.getByRole("button", { name: "Back" }));
  slow.answer(refusal(409, "OUT_OF_STOCK", "Onions (1 kg) is out of stock."));
  expect(
    await screen.findByText("Your order wasn't placed. Onions (1 kg) is out of stock."),
  ).toBeTruthy();
  expect(cart.items()).toHaveLength(1);
});

test("without a clear answer, it says the order may exist and links to the orders", async () => {
  const { user } = open({
    "POST /orders": () => {
      throw new TypeError("Failed to fetch");
    },
  });
  await user.click(await placeButton());
  expect(await screen.findByText(/It may have gone through/)).toBeTruthy();
  expect(cart.items()).toHaveLength(1);
  await user.click(screen.getByRole("button", { name: "Your orders" }));
  expect(await screen.findByRole("heading", { name: "The orders" })).toBeTruthy();
});

test("the same order sent again after coming back to checkout can't become a second one", async () => {
  const { user, sent } = open({
    "POST /orders": () => {
      throw new TypeError("Failed to fetch");
    },
  });
  await user.click(await placeButton());
  expect(await screen.findByText(/It may have gone through/)).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Back" }));
  await user.click(await screen.findByRole("link", { name: "Checkout" }));
  await user.click(await placeButton());
  await waitFor(() => expect(sent.filter((s) => s.request === "POST /orders")).toHaveLength(2));
  const [first, second] = sent
    .filter((s) => s.request === "POST /orders")
    .map((s) => JSON.parse(s.body).idempotencyKey);
  expect(second).toBe(first);
});

test.each([
  ["cancelled", 2],
  ["confirmed", 1],
] as const)("trying again when the first order is %s sends %i more", async (status, count) => {
  let tries = 0;
  const keysSent = new Set<string>();
  const { user, sent } = open({
    "POST /orders": (body: string) => {
      keysSent.add(JSON.parse(body).idempotencyKey);
      tries++;
      if (tries === 1) throw new TypeError("Failed to fetch");
      return Response.json(tries === 2 ? { ...order, status } : order, { status: 201 });
    },
  });
  await user.click(await placeButton());
  expect(await screen.findByText(/It may have gone through/)).toBeTruthy();
  await user.click(await placeButton());
  expect(await screen.findByRole("heading", { name: "The order" })).toBeTruthy();
  expect(sent.filter((s) => s.request === "POST /orders")).toHaveLength(1 + count);
  expect(keysSent.size).toBe(count);
  await waitFor(() => expect(screen.queryByText(/It may have gone through/)).toBeNull());
});

test("something added while the order was being sent stays in the cart", async () => {
  const slow = slowAnswer();
  const { user } = open(slow.api);
  await user.click(await placeButton());
  await user.click(screen.getByRole("button", { name: "Back" }));
  cart.add({ ...onions, slug: "onions" });
  slow.answer(Response.json(order, { status: 201 }));
  expect(await screen.findByText(/Your order is placed. You can see it in/)).toBeTruthy();
  expect(cart.items().map((i) => i.qty)).toEqual([1]);
});

test("a changed total is refused, then shown on the button", async () => {
  const message = "Prices have changed. Please check the new total, then place your order.";
  let total = 30200;
  const { user } = open({
    "POST /cart/quote": () => Response.json({ ...quote, deliveryFee: total - 28200, total }),
    "POST /orders": () => refusal(409, "CONFLICT", message),
  });
  const button = await placeButton();
  total = 31200;
  await user.click(button);
  expect(await screen.findByText(message)).toBeTruthy();
  expect(await placeButton("Place order · pay ₹312 by UPI")).toBeTruthy();
});

test("a chosen time that closes isn't swapped for another one", async () => {
  let options = slots(morning, evening);
  const { user } = open({ "GET /slots": () => Response.json(options) });
  await placeButton();
  expect(radio(/7–9 AM/).checked).toBe(true);
  await user.click(radio(/5–7 PM/));

  options = slots();
  await queryClient.invalidateQueries({ queryKey: keys.slots });
  expect(await screen.findByText(/The time you chose isn't available any more/)).toBeTruthy();
  expect(radio(/Express/).checked).toBe(false);
  expect((await placeButton(/Place order/)).disabled).toBe(true);
  expect(screen.getByText("Choose a delivery time.")).toBeTruthy();

  await user.click(radio(/Express/));
  expect(screen.queryByText(/The time you chose/)).toBeNull();
  await waitFor(async () => expect((await placeButton(/Place order/)).disabled).toBe(false));
});

test("the chosen time and payment are kept while adding an address", async () => {
  const { user } = open({ "GET /addresses": { items: [] } });
  await user.click(await screen.findByRole("radio", { name: /5–7 PM/ }));
  await user.click(radio(/Pay on delivery/));
  await user.click(screen.getByRole("link", { name: "Add a new address" }));
  await user.click(await screen.findByRole("link", { name: "Save address" }));
  expect((await screen.findByRole("radio", { name: /5–7 PM/ })).matches(":checked")).toBe(true);
  expect(radio(/Pay on delivery/).checked).toBe(true);
});

test("starts with an address in the area the customer shops in, and marks those too far", async () => {
  const work = { ...home, id: "6b2a29014ea82c0bfb3e31d2", label: "Work", isDefault: false };
  open({ "GET /addresses": { items: [{ ...home, pincode: "110001" }, work] } });
  await placeButton();
  expect(radio(/Work/).checked).toBe(true);
  expect(deliveryLocation.get()?.pincode).toBe("400001");
  expect(
    await screen.findByRole("radio", { name: /Home.*We don't deliver here yet/ }),
  ).toBeTruthy();
  expect(screen.getAllByText("We don't deliver here yet")).toHaveLength(1);
});

test("the bar says why the order can't be placed", async () => {
  open({
    "POST /cart/quote": { ...quote, canOrder: false, blockers: ["items_need_attention"] },
  });
  expect((await placeButton("Place order")).disabled).toBe(true);
  // Once next to the bill, far below on a phone, and once at the button.
  const texts = await screen.findAllByText(/Some items can't be ordered as they are/);
  expect(texts).toHaveLength(2);
  expect(texts.filter((el) => el.closest("[role=status]"))).toHaveLength(1);
  expect(screen.getAllByRole("link", { name: "Review cart" })).toHaveLength(2);
});

test("a new customer sees the bill before adding an address", async () => {
  open({ "GET /addresses": { items: [] } });
  expect(await screen.findByText("Add a delivery address to place your order.")).toBeTruthy();
  expect(await screen.findByText("₹302")).toBeTruthy();
});
