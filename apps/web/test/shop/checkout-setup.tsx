import { screen } from "@testing-library/react";
import { Link } from "react-router";
import type { Address, CartQuote, DeliveryOptions, Order } from "#shared";
import { cart } from "@/features/shop/cart/cart.ts";
import { CheckoutPage } from "@/features/shop/checkout/CheckoutPage.tsx";
import { forgetChoices } from "@/features/shop/checkout/choices.ts";
import { forgetUnansweredOrder } from "@/features/shop/checkout/submit-order.ts";
import { UnansweredOrder } from "@/features/shop/checkout/UnansweredOrder.tsx";
import { deliveryLocation } from "@/features/shop/location/location.ts";
import { customerSession } from "@/lib/session.ts";
import { openPage, order, settings } from "../render.tsx";

const [ordered] = order.items as [Order["items"][number]];
export const { qty, ...onions } = ordered;

export const quote: CartQuote = {
  lines: [{ ...onions, qty, stock: 9, problem: null }],
  subtotal: 28200,
  deliveryFee: 2000,
  expressFee: 0,
  total: 30200,
  minOrderValue: 9900,
  canOrder: true,
  blockers: [],
};
export const morning = { id: "6b2a29014ea82c0bfb3e31c1", label: "7–9 AM", startTime: "07:00" };
export const evening = { id: "6b2a29014ea82c0bfb3e31c2", label: "5–7 PM", startTime: "17:00" };
export const slots = (...open: (typeof morning)[]): DeliveryOptions => ({
  days: [{ date: "2030-01-02", label: "Tomorrow", slots: open }],
  express: { enabled: true, fee: 3000 },
});
export const home: Address = {
  id: "6b2a29014ea82c0bfb3e31d1",
  label: "Home",
  name: "Asha Rao",
  phone: "+919876543210",
  line1: "12 Marine Drive",
  pincode: "400001",
  location: { lat: 18.93, lng: 72.83 },
  isDefault: true,
};

export const mom: Address = {
  ...home,
  id: "6b2a29014ea82c0bfb3e31d3",
  label: "Mom",
  line1: "9 Mint Road",
  isDefault: false,
};

export const asha = { id: "6b2a29014ea82c0bfb3e31b3", name: "Asha Rao", phone: "+919876543210" };

/** Asha is logged in, shops in Fort and has onions in the cart. */
export function startCheckout() {
  forgetUnansweredOrder();
  forgetChoices();
  customerSession.signIn({ accessToken: "token", expiresAt: "2030-01-01T00:00:00.000Z" });
  deliveryLocation.set({ pincode: "400001", area: "Fort" });
  cart.clear();
  cart.add({ ...onions, slug: "onions" }, qty);
}

const CartStub = () => (
  <>
    <h1>The cart</h1>
    <UnansweredOrder />
    <Link to="/checkout">Checkout</Link>
  </>
);

/** Saves an address that is already in the list: as if it was just added. */
const AddressStub = () => (
  <Link to="/checkout" state={{ addressId: mom.id }}>
    Save address
  </Link>
);

export const openCheckout = (api: Record<string, unknown> = {}) =>
  openPage(
    "/checkout",
    [
      { path: "/checkout", Component: CheckoutPage },
      { path: "/cart", element: <CartStub /> },
      { path: "/orders", element: <h1>The orders</h1> },
      { path: "/orders/:id", element: <h1>The order</h1> },
      { path: "/account/addresses/new", Component: AddressStub },
    ],
    {
      "GET /me": asha,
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
export const placeButton = async (label: string | RegExp = "Place order · pay ₹302 by UPI") =>
  (await screen.findAllByRole("button", { name: label }))[0] as HTMLButtonElement;
export const radio = (label: RegExp) =>
  screen.getByRole("radio", { name: label }) as HTMLInputElement;

/** An answer to POST /orders that comes only when the test says so. */
export function slowAnswer() {
  let answer: (response: Response) => void = () => {};
  const response = new Promise<Response>((resolve) => {
    answer = resolve;
  });
  return { api: { "POST /orders": () => response }, answer };
}
