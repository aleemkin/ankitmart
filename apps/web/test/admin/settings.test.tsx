import { screen, waitFor } from "@testing-library/react";
import { expect, test } from "vitest";
import type { Settings } from "#shared";
import { adminKeys } from "@/features/admin/queries.ts";
import { SettingsPage } from "@/features/admin/settings/SettingsPage.tsx";
import { queryClient } from "@/lib/query.ts";
import { openPage, settings } from "../render.tsx";

const slot = { id: "6b2a29014ea82c0bfb3e31b5", label: "5–7 PM", startTime: "17:00" };

/** Settings against an API that keeps what is saved. */
function open(changes: Partial<Settings> = {}, slotOn = true) {
  const shop = { now: { ...settings, ...changes } };
  const page = openPage("/", [{ path: "/", Component: SettingsPage }], {
    "GET /admin/settings": () => Response.json(shop.now),
    "GET /admin/slots": { items: [{ ...slot, isActive: slotOn }] },
    "PATCH /admin/settings": (body: string) => {
      shop.now = { ...shop.now, ...JSON.parse(body) };
      return Response.json(shop.now);
    },
  });
  return { ...page, shop };
}
const box = (label: string) => screen.getByLabelText<HTMLInputElement>(label);

test("the boxes nobody touched follow a change made on another device", async () => {
  // Seen a moment ago, so it counts as fresh.
  queryClient.setQueryData(adminKeys.settings, settings);
  const { user, sent, shop } = open({ deliveryFee: 3500, storeOpen: false });
  await waitFor(() => expect(box("Delivery fee (₹)").value).toBe("35"));
  expect(screen.getByText("The shop is closed")).toBeTruthy();

  await user.type(box("Shop name"), " Fort");
  shop.now = { ...shop.now, deliveryFee: 4000, shopName: "Fresh" };
  await queryClient.invalidateQueries({ queryKey: adminKeys.settings });
  await waitFor(() => expect(box("Delivery fee (₹)").value).toBe("40"));
  expect(box("Shop name").value).toBe("AnkitMart Fort");

  await user.click(screen.getByRole("button", { name: "Save settings" }));
  expect(await screen.findByText("Settings saved")).toBeTruthy();
  expect(JSON.parse(sent[0]?.body ?? "")).toEqual({ shopName: "AnkitMart Fort" });
  expect(document.documentElement.dataset.unsaved).toBeUndefined();
});

test("closing the shop reminds of the orders that are still due", async () => {
  const { user } = open();
  await user.click(await screen.findByRole("switch", { name: /The shop is open/ }));
  expect(
    await screen.findByText(
      "The shop is closed for new orders. Orders already placed still need delivering.",
    ),
  ).toBeTruthy();
  expect(
    await screen.findByText(/can't order. Orders already placed still need delivering/),
  ).toBeTruthy();
});

test("an open shop without any delivery time doesn't say that customers can order", async () => {
  open({ expressEnabled: false }, false);
  expect(
    await screen.findByText("But no delivery slot is on, and Express is off, so nobody can order."),
  ).toBeTruthy();
  expect(screen.queryByText("Customers can place orders.")).toBeNull();
});

test("Express alone, or one slot, is enough to order", async () => {
  open({}, false);
  expect(await screen.findByText("Customers can place orders.")).toBeTruthy();
});

test("the warning about a missing phone number is there while the box is empty", async () => {
  const { user } = open();
  const phone = await screen.findByLabelText("Phone number for customers");
  expect(screen.queryByText(/there is no number yet/)).toBeNull();
  await user.clear(phone);
  expect(screen.getByText(/there is no number yet/)).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Save settings" }));
  expect(await screen.findByText("Settings saved")).toBeTruthy();
});

test("changing UPI says what happens to orders that aren't paid yet", async () => {
  const { user } = open();
  const upi = await screen.findByRole("switch", { name: /^UPI payment/ });
  const stillPaid = "Orders already placed with UPI can still be paid.";
  expect(screen.queryByText(stillPaid)).toBeNull();
  await user.click(upi);
  expect(screen.getByText(stillPaid)).toBeTruthy();

  expect(screen.queryByText(/old account/)).toBeNull();
  await user.type(box("Shop's UPI ID"), "x");
  expect(screen.getByText(/Look for payments made before this in the old account/)).toBeTruthy();
});

test("a fee has a highest amount, also for a scanned barcode", async () => {
  const { user, sent } = open();
  const fee = await screen.findByLabelText("Minimum order (₹)");
  await user.clear(fee);
  await user.type(fee, "8901234567890123");
  await user.click(screen.getByRole("button", { name: "Save settings" }));
  expect(await screen.findByText("Enter an amount up to ₹10,000")).toBeTruthy();
  expect(sent).toEqual([]);
});
