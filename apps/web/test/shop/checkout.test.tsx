import { act, cleanup, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import type { Address } from "#shared";
import { cart } from "@/features/shop/cart/cart.ts";
import { deliveryLocation } from "@/features/shop/location/location.ts";
import { keys } from "@/features/shop/queries.ts";
import { queryClient } from "@/lib/query.ts";
import { order, refusal, settings } from "../render.tsx";
import {
  asha,
  evening,
  home,
  mom,
  morning,
  onions,
  openCheckout,
  placeButton,
  quote,
  radio,
  slots,
  slowAnswer,
  startCheckout,
} from "./checkout-setup.tsx";

beforeEach(startCheckout);

test("placing an order sends the total shown, empties the cart and opens the order", async () => {
  const { user, sent } = openCheckout();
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
  const { user } = openCheckout(slow.api);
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
  const { user } = openCheckout(slow.api);
  await user.click(await placeButton());
  await user.click(screen.getByRole("button", { name: "Back" }));
  slow.answer(refusal(409, "OUT_OF_STOCK", "Onions (1 kg) is out of stock."));
  expect(
    await screen.findByText("Your order wasn't placed. Onions (1 kg) is out of stock."),
  ).toBeTruthy();
  expect(cart.items()).toHaveLength(1);
});

test("something added while the order was being sent stays in the cart", async () => {
  const slow = slowAnswer();
  const { user } = openCheckout(slow.api);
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
  const { user } = openCheckout({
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
  const { user } = openCheckout({ "GET /slots": () => Response.json(options) });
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
  const { user } = openCheckout({ "GET /addresses": { items: [] } });
  await user.click(await screen.findByRole("radio", { name: /5–7 PM/ }));
  await user.click(radio(/Pay on delivery/));
  await user.click(screen.getByRole("link", { name: "Add a new address" }));
  await user.click(await screen.findByRole("link", { name: "Save address" }));
  expect((await screen.findByRole("radio", { name: /5–7 PM/ })).matches(":checked")).toBe(true);
  expect(radio(/Pay on delivery/).checked).toBe(true);
});

test("starts with an address in the area the customer shops in, and marks those too far", async () => {
  const work = { ...home, id: "6b2a29014ea82c0bfb3e31d2", label: "Work", isDefault: false };
  openCheckout({ "GET /addresses": { items: [{ ...home, pincode: "110001" }, work] } });
  await placeButton();
  expect(radio(/Work/).checked).toBe(true);
  expect(deliveryLocation.get()?.pincode).toBe("400001");
  expect(
    await screen.findByRole("radio", { name: /Home.*We're not delivering here right now/ }),
  ).toBeTruthy();
  expect(screen.getAllByText("We're not delivering here right now")).toHaveLength(1);
});

test("the bar says why the order can't be placed", async () => {
  openCheckout({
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
  openCheckout({ "GET /addresses": { items: [] } });
  expect(await screen.findByText("Add a delivery address to place your order.")).toBeTruthy();
  expect(await screen.findByText("₹302")).toBeTruthy();
});

test("the chosen slot is sent with its label, and has to be chosen again when that changes", async () => {
  let options = slots(morning, evening);
  const { user, sent } = openCheckout({ "GET /slots": () => Response.json(options) });
  await user.click(await screen.findByRole("radio", { name: /5–7 PM/ }));
  options = slots(morning, { ...evening, label: "9–11 PM" });
  await queryClient.invalidateQueries({ queryKey: keys.slots });
  expect(await screen.findByText(/The time you chose isn't available any more/)).toBeTruthy();
  expect(radio(/9–11 PM/).checked).toBe(false);

  await user.click(radio(/9–11 PM/));
  await user.click(await placeButton());
  await waitFor(() => expect(sent.some((s) => s.request === "POST /orders")).toBe(true));
  const placed = sent.find((s) => s.request === "POST /orders");
  expect(JSON.parse(placed?.body ?? "").delivery).toEqual({
    type: "slot",
    slotId: evening.id,
    date: "2030-01-02",
    slotLabel: "9–11 PM",
  });
});

// ── The address ──────────────────────────────────────────────────────────────────────────────

const tap = (address: Address) =>
  deliveryLocation.set({ pincode: address.pincode, area: "Fort", addressId: address.id });

test("starts with the address tapped in the location dialog, not the default one", async () => {
  tap(mom);
  const { user, sent } = openCheckout({ "GET /addresses": { items: [home, mom] } });
  await user.click(await placeButton());
  const placed = sent.find((s) => s.request === "POST /orders");
  expect(JSON.parse(placed?.body ?? "").addressId).toBe(mom.id);
});

test("an address tapped over the open checkout is selected; one picked later counts instead", async () => {
  const { user } = openCheckout({ "GET /addresses": { items: [home, mom] } });
  await placeButton();
  expect(radio(/Home/).checked).toBe(true);
  act(() => tap(mom));
  expect(radio(/Mom/).checked).toBe(true);

  await user.click(radio(/Home/));
  expect(radio(/Home/).checked).toBe(true);
  expect(deliveryLocation.get()).toEqual({ pincode: "400001", area: "Fort" });
});

test("an address picked at checkout is still picked after going back to the cart", async () => {
  const { user } = openCheckout({ "GET /addresses": { items: [home, mom] } });
  await placeButton();
  await user.click(radio(/Mom/));
  await user.click(screen.getByRole("button", { name: "Back" }));
  await user.click(await screen.findByRole("link", { name: "Checkout" }));
  await placeButton();
  expect(radio(/Mom/).checked).toBe(true);
});

test("after a reload, the picked address, time and payment are still picked", async () => {
  const items = [home, mom];
  const { user } = openCheckout({ "GET /addresses": { items } });
  await placeButton();
  await user.click(radio(/Mom/));
  await user.click(radio(/5–7 PM/));
  await user.click(radio(/Pay on delivery/));
  cleanup();
  vi.resetModules(); // only what's in the browser's storage is left
  const reloaded = await import("@/features/shop/checkout/picked.ts");
  expect(reloaded.pickedBy(asha.id)).toMatchObject({
    addressId: mom.id,
    delivery: { type: "slot", slotId: evening.id },
    paymentMethod: "cod",
  });
  expect(reloaded.pickedBy("somebody-else")).toEqual({ userId: "somebody-else" });
});

test("an address picked later counts instead of the one added from checkout", async () => {
  const { user } = openCheckout({ "GET /addresses": { items: [home, mom] } });
  await placeButton();
  await user.click(screen.getByRole("link", { name: "Add a new address" }));
  await user.click(await screen.findByRole("link", { name: "Save address" }));
  await placeButton();
  expect(radio(/Mom/).checked).toBe(true);
  await user.click(radio(/Home/));
  await user.click(screen.getByRole("button", { name: "Back" }));
  await user.click(await screen.findByRole("link", { name: "Checkout" }));
  await placeButton();
  expect(radio(/Home/).checked).toBe(true);
});

test("choosing another area over the open checkout follows it, or asks for an address there", async () => {
  const colaba = { ...mom, pincode: "400005" };
  openCheckout({ "GET /addresses": { items: [home, colaba] } });
  await placeButton();
  act(() => deliveryLocation.set({ pincode: "400005", area: "Colaba" }));
  expect(radio(/Mom/).checked).toBe(true);
  act(() => deliveryLocation.set({ pincode: "400020", area: "Churchgate" }));
  expect(radio(/Mom/).checked).toBe(false);
  expect(radio(/Home/).checked).toBe(false);
  expect(await screen.findAllByText("Choose or add an address in Churchgate.")).toHaveLength(2);
  expect((await placeButton(/Place order/)).disabled).toBe(true);
});

test("a tapped address counts also when its pincode was corrected since", async () => {
  tap(mom);
  openCheckout({
    "GET /addresses": { items: [home, { ...mom, pincode: "400005" }] },
    "GET /pincodes/check/400005": { code: "400005", serviceable: true, area: "Colaba" },
  });
  await placeButton();
  expect(radio(/Mom/).checked).toBe(true);
  await waitFor(() =>
    expect(deliveryLocation.get()).toEqual({
      pincode: "400005",
      area: "Colaba",
      addressId: mom.id,
    }),
  );
});

test("a chosen address that was deleted elsewhere is never swapped for another", async () => {
  let items = [home, mom];
  const message = "This address was deleted. Please choose another one.";
  const { user, sent } = openCheckout({
    "GET /addresses": () => Response.json({ items }),
    "POST /orders": () => refusal(404, "NOT_FOUND", message),
  });
  await placeButton();
  await user.click(radio(/Mom/));
  items = [home];
  await user.click(await placeButton());
  expect(await screen.findByText(message)).toBeTruthy();
  expect(await screen.findByText(/The address you chose was deleted/)).toBeTruthy();
  expect(radio(/Home/).checked).toBe(false);
  expect(screen.getByText("Choose a delivery address.")).toBeTruthy();
  expect((await placeButton(/Place order/)).disabled).toBe(true);

  await user.click(radio(/Home/));
  expect(screen.queryByText(/The address you chose was deleted/)).toBeNull();
  await waitFor(async () => expect((await placeButton()).disabled).toBe(false));
  expect(sent.filter((s) => s.request === "POST /orders")).toHaveLength(1);
});

// ── Payment ──────────────────────────────────────────────────────────────────────────────────

test("a chosen way to pay that is switched off isn't swapped for the other", async () => {
  let now = settings;
  const { user } = openCheckout({ "GET /settings/public": () => Response.json(now) });
  await placeButton();
  await user.click(radio(/Pay on delivery/));
  now = { ...settings, codEnabled: false };
  await queryClient.invalidateQueries({ queryKey: keys.settings });
  expect(await screen.findByText(/Pay on delivery isn't available any more/)).toBeTruthy();
  expect(radio(/Pay now by UPI/).checked).toBe(false);
  expect(screen.getByText("Choose how to pay.")).toBeTruthy();
  expect((await placeButton(/Place order/)).disabled).toBe(true);

  // Also after leaving checkout and coming back.
  await user.click(screen.getByRole("button", { name: "Back" }));
  await user.click(await screen.findByRole("link", { name: "Checkout" }));
  expect(await screen.findByText(/Pay on delivery isn't available any more/)).toBeTruthy();
  await user.click(radio(/Pay now by UPI/));
  expect(screen.queryByText(/isn't available any more/)).toBeNull();
  await waitFor(async () => expect((await placeButton()).disabled).toBe(false));
});

test("someone who hasn't chosen how to pay gets the method that is on", async () => {
  openCheckout({ "GET /settings/public": { ...settings, upiEnabled: false } });
  await placeButton("Place order · ₹302");
  expect(radio(/Pay on delivery/).checked).toBe(true);
  expect(screen.queryByText(/isn't available any more/)).toBeNull();
});
