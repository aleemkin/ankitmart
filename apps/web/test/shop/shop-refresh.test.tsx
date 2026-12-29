import { focusManager } from "@tanstack/react-query";
import { act, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { useDeliveryOptions } from "@/features/shop/cart/queries.ts";
import { useProduct, useProducts } from "@/features/shop/catalog/queries.ts";
import { ShopTicker } from "@/features/shop/home/ShopTicker.tsx";
import { useServedAreas } from "@/features/shop/location/queries.ts";
import { useSettings } from "@/features/shop/queries.ts";
import { openPage, settings } from "../render.tsx";

afterEach(() => focusManager.setFocused(undefined));

/** Uses everything the shop loads that the admin can change, besides categories and banners. */
function Shop() {
  const loaded = [
    useProducts({}).data,
    useProduct("salt").data,
    useDeliveryOptions().data,
    useServedAreas().data,
    useSettings().data,
  ];
  return loaded.every(Boolean) ? <p>Loaded</p> : null;
}

test("coming back to an open shop tab loads what the admin changed meanwhile", async () => {
  const reads = ["/products", "/products/salt", "/slots", "/pincodes", "/settings/public"];
  openPage("/", [{ path: "/", Component: Shop }], {
    "GET /products": { items: [], page: 1, hasMore: false, total: 0 },
    "GET /products/salt": { name: "Salt" },
    "GET /slots": { slots: [] },
    "GET /pincodes": { items: [] },
    "GET /settings/public": settings,
  });
  const times = (path: string) =>
    vi.mocked(fetch).mock.calls.filter(([r]) => new URL((r as Request).url).pathname === path)
      .length;
  await screen.findByText("Loaded");
  expect(reads.map(times)).toEqual([1, 1, 1, 1, 1]);

  act(() => focusManager.setFocused(false));
  act(() => focusManager.setFocused(true));
  await waitFor(() => expect(reads.map(times)).toEqual([2, 2, 2, 2, 2]));
});

test.each([
  [0, "Free delivery"],
  [2000, "Delivery ₹20"],
])("the strip on the home page words a delivery fee of %i as %s", async (deliveryFee, text) => {
  openPage("/", [{ path: "/", Component: ShopTicker }], {
    "GET /settings/public": { ...settings, deliveryFee },
  });
  // Twice, since the strip repeats itself to scroll without a gap.
  expect(await screen.findAllByText(text)).toHaveLength(2);
});

test("an Express fee of 0 isn't shown as +₹0", async () => {
  openPage("/", [{ path: "/", Component: ShopTicker }], {
    "GET /settings/public": { ...settings, expressFee: 0 },
  });
  expect(await screen.findAllByText("Express delivery")).toHaveLength(2);
});

test.each([
  [{}, "Pay by UPI now, or cash or UPI at your door"],
  [{ upiEnabled: false }, "Pay by cash or UPI at your door"],
  [{ codEnabled: false }, "Pay by UPI"],
])("how to pay, with %o", async (change, text) => {
  openPage("/", [{ path: "/", Component: ShopTicker }], {
    "GET /settings/public": { ...settings, ...change },
  });
  expect(await screen.findAllByText(text)).toHaveLength(2);
});

test("the strip leaves out picking a slot while every slot is off", async () => {
  openPage("/", [{ path: "/", Component: ShopTicker }], {
    "GET /settings/public": settings,
    "GET /slots": { days: [{ date: "2030-01-02", label: "Tomorrow", slots: [] }] },
  });
  await screen.findAllByText("Express delivery +₹30");
  await waitFor(() => expect(screen.queryByText("Pick your delivery slot")).toBeNull());
});
