import { screen, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { ShopLayout } from "@/features/shop/layout/ShopLayout.tsx";
import { deliveryLocation } from "@/features/shop/location/location.ts";
import { openPage, settings } from "./render.tsx";

vi.stubGlobal("scrollTo", () => {});

const open = (path: string, serviceable: boolean) =>
  openPage(path, [{ path: "*", Component: ShopLayout }], {
    "GET /settings/public": settings,
    "GET /categories": { items: [] },
    "GET /pincodes": { items: [{ code: "400005", area: "Colaba" }] },
    "GET /pincodes/check/400001": { code: "400001", serviceable, area: "Fort" },
  });
const asked = () =>
  vi.mocked(fetch).mock.calls.some(([request]) => (request as Request).url.includes("/check/"));

test("a chosen area the shop stopped serving is forgotten, and the customer picks another", async () => {
  deliveryLocation.set({ pincode: "400001", area: "Fort" });
  open("/", false);
  expect(await screen.findByText(/We don't deliver to 400001 any more/)).toBeTruthy();
  expect(deliveryLocation.get()).toBeNull();
  expect(await screen.findByRole("dialog")).toBeTruthy();
});

test("an area the shop serves is kept, even if a cached list doesn't have it yet", async () => {
  deliveryLocation.set({ pincode: "400001", area: "Fort" });
  open("/", true);
  await waitFor(() => expect(asked()).toBe(true));
  await new Promise((done) => setTimeout(done, 50));
  expect(deliveryLocation.get()?.pincode).toBe("400001");
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("orders stay open without a location, so a switched-off area can't lock them", async () => {
  deliveryLocation.set({ pincode: "400001", area: "Fort" });
  open("/orders/6b2a29014ea82c0bfb3e31bc", false);
  await screen.findAllByText(/Fort/);
  await new Promise((done) => setTimeout(done, 50));
  expect(asked()).toBe(false);
  deliveryLocation.set(null);
  await new Promise((done) => setTimeout(done, 50));
  expect(screen.queryByRole("dialog")).toBeNull();
});
