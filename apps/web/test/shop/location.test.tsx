import { act, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import type { Address } from "#shared";
import { ShopLayout } from "@/features/shop/layout/ShopLayout.tsx";
import { deliveryLocation } from "@/features/shop/location/location.ts";
import { customerSession } from "@/lib/session.ts";
import { openPage, order, refusal, settings } from "../render.tsx";

vi.stubGlobal("scrollTo", () => {});
beforeEach(() => deliveryLocation.set(null));

const open = (path: string, serviceable: boolean) =>
  openPage(path, [{ path: "*", Component: ShopLayout }], {
    "GET /settings/public": settings,
    "GET /categories": { items: [] },
    "GET /pincodes": { items: [{ code: "400005", area: "Colaba" }] },
    "GET /pincodes/check/400001": { code: "400001", serviceable, area: "Fort" },
  });
/** The home page with no location chosen, so the dialog is open and can't be closed. */
const openDialog = (api: Record<string, unknown> = {}) =>
  openPage("/", [{ path: "*", Component: ShopLayout }], {
    "GET /settings/public": settings,
    "GET /categories": { items: [] },
    "GET /pincodes": { items: [{ code: "400005", area: "Colaba", pin: null }] },
    ...api,
  });
const FORT = { code: "400001", area: "Fort", pin: { lat: 18.9322, lng: 72.8347 } };
const COLABA = { code: "400005", area: "Colaba", pin: { lat: 18.9067, lng: 72.8147 } };

/** The phone answers with a position in Fort, or with a GeolocationPositionError code. */
const phoneAnswers = (errorCode?: number) =>
  vi.stubGlobal("navigator", {
    ...navigator,
    userAgent: navigator.userAgent,
    geolocation: {
      getCurrentPosition: (ok: PositionCallback, fail: PositionErrorCallback) =>
        errorCode
          ? fail({ code: errorCode } as GeolocationPositionError)
          : ok({ coords: { latitude: 18.93, longitude: 72.83 } } as GeolocationPosition),
    },
  });
const asked = () =>
  vi.mocked(fetch).mock.calls.some(([request]) => (request as Request).url.includes("/check/"));

test("a chosen area the shop stopped serving is forgotten, and the customer picks another", async () => {
  deliveryLocation.set({ pincode: "400001", area: "Fort" });
  open("/", false);
  expect(await screen.findByText(/We're not delivering to 400001 right now/)).toBeTruthy();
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

test("detecting never says an area isn't served when it can't tell", async () => {
  phoneAnswers();
  let loads = false;
  const { user } = openDialog({
    "GET /pincodes": () =>
      loads
        ? Response.json({ items: [{ code: "400001", area: "Fort", pin: null }] })
        : refusal(404, "NOT_FOUND", "Down"),
  });
  const detect = await screen.findByRole("button", { name: "Detect my location" });
  expect(await screen.findByText(/Couldn't load our areas/)).toBeTruthy();
  await user.click(detect);
  expect(await screen.findByText(/Couldn't load the areas we deliver to/)).toBeTruthy();
  // Loaded this time, but the area has no pin on the map.
  loads = true;
  await user.click(detect);
  expect(await screen.findByText(/We couldn't match your location to an area/)).toBeTruthy();
});

test.each([
  [1, /Location access is off/],
  [3, /Couldn't find your location/],
])("a location failure with code %i gives its own reason", async (code, text) => {
  phoneAnswers(code);
  const { user } = openDialog();
  await user.click(await screen.findByRole("button", { name: "Detect my location" }));
  expect(await screen.findByText(text)).toBeTruthy();
});

test("a pincode typed with a space can be checked with a button", async () => {
  const { user } = openDialog({
    "GET /pincodes/check/400001": { code: "400001", serviceable: false },
  });
  await user.type(await screen.findByRole("searchbox", { name: /area or pincode/ }), "400 001");
  await user.click(await screen.findByRole("button", { name: "Check pincode 400001" }));
  expect(await screen.findByText("We don't deliver to 400001 yet")).toBeTruthy();
});

test("the dialog that can't be closed still leads to logging in", async () => {
  const { user } = openDialog();
  await user.click(await screen.findByRole("link", { name: "Log in" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

test("with every area switched off, the dialog says so", async () => {
  openDialog({ "GET /pincodes": { items: [] } });
  expect(await screen.findByText(/We're not delivering anywhere right now/)).toBeTruthy();
});

test("a tapped saved address is kept with the area, and named", async () => {
  customerSession.signIn({ accessToken: "token", expiresAt: "2030-01-01T00:00:00.000Z" });
  const mom: Address = {
    ...order.address,
    id: "6b2a29014ea82c0bfb3e31d3",
    label: "Mom",
    line1: "9 Mint Road",
    location: FORT.pin,
    isDefault: false,
  };
  const { user } = openDialog({
    "GET /addresses": { items: [mom, { ...mom, id: "x", label: "Office", pincode: "400005" }] },
    "GET /pincodes/check/400001": { code: "400001", serviceable: true, area: "Fort" },
    "GET /pincodes/check/400005": { code: "400005", serviceable: false },
  });
  // One in an area that's switched off, perhaps only for today.
  await user.click(await screen.findByRole("button", { name: /Office/ }));
  expect(await screen.findByText("We're not delivering to 400005 right now")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Try another location" }));

  await user.click(await screen.findByRole("button", { name: /Mom/ }));
  expect(await screen.findByText("Delivering to Mom, 9 Mint Road")).toBeTruthy();
  expect(deliveryLocation.get()).toEqual({ pincode: "400001", area: "Fort", addressId: mom.id });
  customerSession.clear();
});

test("a late answer from the phone doesn't undo the area chosen meanwhile", async () => {
  let answer = () => {};
  vi.stubGlobal("navigator", {
    ...navigator,
    userAgent: navigator.userAgent,
    geolocation: {
      getCurrentPosition: (ok: PositionCallback) => {
        answer = () => ok({ coords: { latitude: 18.93, longitude: 72.83 } } as GeolocationPosition);
      },
    },
  });
  const { user } = openDialog({
    "GET /pincodes": { items: [COLABA, FORT] },
    "GET /pincodes/check/400001": { code: "400001", serviceable: true, area: "Fort" },
    "GET /pincodes/check/400005": { code: "400005", serviceable: true, area: "Colaba" },
  });
  const settle = () => act(() => new Promise((done) => setTimeout(done, 50)));
  await user.click(await screen.findByRole("button", { name: "Detect my location" }));
  expect(screen.getByRole("button", { name: "Finding you…" })).toBeTruthy();
  await user.click(await screen.findByRole("button", { name: /Colaba/ }));
  await waitFor(() => expect(deliveryLocation.get()?.pincode).toBe("400005"));
  answer();
  await settle();
  expect(deliveryLocation.get()?.pincode).toBe("400005");

  // Closed while it was still finding.
  await user.click(screen.getByRole("button", { name: /Delivering to Colaba/ }));
  await user.click(await screen.findByRole("button", { name: "Detect my location" }));
  await user.click(screen.getByRole("button", { name: "Close" }));
  answer();
  await settle();
  expect(deliveryLocation.get()?.pincode).toBe("400005");
  expect(screen.queryByText(/Nearest area we deliver to/)).toBeNull();
});

test("a renamed area gets its new name without a word", async () => {
  deliveryLocation.set({ pincode: "400001", area: "Frot", addressId: "a1" });
  open("/", true);
  await waitFor(() =>
    expect(deliveryLocation.get()).toEqual({ pincode: "400001", area: "Fort", addressId: "a1" }),
  );
  expect(screen.queryByRole("dialog")).toBeNull();
});

test.each([
  ["4100", "Type all 6 digits of your pincode."],
  ["012345", "Check the pincode: it has 6 digits and doesn't start with 0."],
  ["4000761", "Check the pincode: it has 6 digits and doesn't start with 0."],
  ["bandra", "No area by that name. Try your 6-digit pincode."],
])("searching for %s says what's wrong", async (typed, text) => {
  const { user } = openDialog();
  await screen.findByRole("button", { name: /Colaba/ });
  await user.type(screen.getByRole("searchbox", { name: /area or pincode/ }), typed);
  expect(await screen.findByText(text)).toBeTruthy();
});

test("the first 6 areas show at once", async () => {
  const items = ["A1", "A2", "A3", "A4", "A5", "A6", "A7", "A8"].map((area, i) => ({
    code: `40000${i + 1}`,
    area,
    pin: null,
  }));
  const { user } = openDialog({ "GET /pincodes": { items } });
  expect(await screen.findByRole("button", { name: /A6/ })).toBeTruthy();
  expect(screen.queryByRole("button", { name: /A7/ })).toBeNull();
  await user.click(screen.getByRole("button", { name: "View 2 more" }));
  expect(screen.getByRole("button", { name: /A8/ })).toBeTruthy();
});
