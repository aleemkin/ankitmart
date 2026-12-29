import { screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import type { CartQuote } from "#shared";
import { CartPage } from "@/features/shop/cart/CartPage.tsx";
import { cart } from "@/features/shop/cart/cart.ts";
import { ShopLayout } from "@/features/shop/layout/ShopLayout.tsx";
import { deliveryLocation } from "@/features/shop/location/location.ts";
import { openPage, settings } from "../render.tsx";
import { onions, quote } from "./checkout-setup.tsx";

vi.stubGlobal("scrollTo", () => {});

const [line] = quote.lines as [CartQuote["lines"][number]];
const blocked = (problem: "out_of_stock" | "not_enough_stock", stock: number): CartQuote => ({
  ...quote,
  lines: [{ ...line, problem, stock }],
  subtotal: 0,
  total: 2000,
  canOrder: false,
  blockers: ["items_need_attention"],
});

beforeEach(() => {
  deliveryLocation.set({ pincode: "400001", area: "Fort" });
  cart.clear();
  cart.add({ ...onions, slug: "onions" }, 2);
});

const open = (answer: unknown) =>
  openPage("/cart", [{ path: "/cart", Component: CartPage }], { "POST /cart/quote": answer });

test("the button says why the cart can't be ordered, and shows the item", async () => {
  const show = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(() => {});
  const { user } = open(blocked("out_of_stock", 0));
  // Once at the button of each layout: phones and wide screens.
  const [button] = await screen.findAllByRole("button", { name: "Show" });
  expect(screen.getAllByText(/1 item can't be ordered\./)).toHaveLength(2);
  await user.click(button as HTMLElement);
  expect(show.mock.contexts[0]).toBe(screen.getByText("Out of stock").closest("li"));
});

test("a cart of which nothing can be ordered has no amount to pay", async () => {
  open(blocked("out_of_stock", 0));
  expect(await screen.findByText("Nothing in your cart can be ordered yet.")).toBeTruthy();
  expect(screen.getByText("–")).toBeTruthy();
  expect(screen.queryByText("To pay")).toBeNull();
});

test.each([
  [
    "store_closed",
    "The shop is closed right now, so we can't take new orders. Your cart is saved.",
  ],
  ["pincode_not_served", "We're not delivering to 400001 right now. Choose another location."],
])("%s is given as the reason at the button too", async (blocker, text) => {
  open({ ...quote, canOrder: false, blockers: [blocker] });
  expect(await screen.findAllByText(text)).toHaveLength(3); // the notice, and at both buttons
});

test("after a change, the old total and the fixed problem go at once", async () => {
  let asked = 0;
  const { user } = open(() =>
    ++asked === 1
      ? Response.json(blocked("not_enough_stock", 1))
      : (new Promise(() => {}) as unknown as Response),
  );
  await user.click(await screen.findByRole("button", { name: "Change to 1" }));
  expect(screen.getByText("…")).toBeTruthy();
  expect(screen.queryByText("Only 1 left")).toBeNull();
  expect(screen.queryByText(/can't be ordered as they are/)).toBeNull();
  expect(cart.items()[0]?.qty).toBe(1);
});

const openShop = (path: string, api: Record<string, unknown> = {}) =>
  openPage(path, [{ path: "*", Component: ShopLayout }], {
    "GET /settings/public": settings,
    "GET /categories": { items: [] },
    "GET /pincodes": { items: [{ code: "400001", area: "Fort", pin: null }] },
    "POST /cart/quote": quote,
    ...api,
  });

test("opening the shop with a cart from before checks its prices once", async () => {
  cart.updatePrices([{ variantId: onions.variantId, price: 9900, mrp: 15000 }]);
  const { sent } = openShop("/");
  expect(
    await screen.findByText("Some prices have changed since you added these items."),
  ).toBeTruthy();
  expect(cart.items()[0]?.price).toBe(14100);
  await waitFor(() => expect(screen.getAllByText("₹282").length).toBeGreaterThan(0));
  cart.setQty(onions.variantId, 3);
  expect(sent.map((s) => s.request)).toEqual(["POST /cart/quote"]);
});

test.each([
  ["/orders", /Orders you've already placed go on as planned\./],
  ["/orders/6b2a29014ea82c0bfb3e31bc", /Orders you've already placed go on as planned\./],
  ["/cart", /You can still browse and fill your cart\./],
])("while the shop is closed, the band on %s fits the page", async (path, text) => {
  openShop(path, { "GET /settings/public": { ...settings, storeOpen: false } });
  expect(await screen.findByText(text)).toBeTruthy();
});
