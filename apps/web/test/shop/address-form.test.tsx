import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { AccountPage } from "@/features/shop/account/AccountPage.tsx";
import { AddressFormPage } from "@/features/shop/account/AddressFormPage.tsx";
import { forgetAddressDraft } from "@/features/shop/account/address-draft.ts";
import { RequireLogin } from "@/features/shop/auth/RequireLogin.tsx";
import { deliveryLocation } from "@/features/shop/location/location.ts";
import { queryClient } from "@/lib/query.ts";
import { customerSession } from "@/lib/session.ts";
import { openPage, order, refusal } from "../render.tsx";

const { name, phone } = order.address;

/** The map on the form, once it's there. Its pictures load or fail only when the test says so. */
async function openMap() {
  const zoomIn = await screen.findByRole("button", { name: "Zoom in" });
  const map = zoomIn.closest(".leaflet-container") as HTMLElement;
  const pictures = (event: "load" | "error") => {
    for (const tile of map.querySelectorAll("img.leaflet-tile")) fireEvent[event](tile);
  };
  /** Moves the map a little to the right, with the keyboard. */
  const move = () => {
    fireEvent.focus(map);
    fireEvent.keyDown(map, { key: "ArrowRight", keyCode: 39 });
  };
  return { map, zoomIn, pictures, move };
}
const unlock = () => screen.getByRole("button", { name: "Set the pin on the map" });

/** The phone says where it is, give or take `accuracy` metres. */
const phoneAt = (latitude: number, longitude: number, accuracy: number) =>
  vi.stubGlobal("navigator", {
    ...navigator,
    userAgent: navigator.userAgent,
    geolocation: {
      getCurrentPosition: (ok: PositionCallback) =>
        ok({ coords: { latitude, longitude, accuracy } } as GeolocationPosition),
    },
  });

test("a landmark can be removed from a saved address", async () => {
  customerSession.signIn({ accessToken: "token", expiresAt: "2030-01-01T00:00:00.000Z" });
  const id = "6b2a29014ea82c0bfb3e31b4";
  const address = {
    ...order.address,
    id,
    label: "Home",
    landmark: "Near the temple",
    location: { lat: 18.94, lng: 72.82 },
    isDefault: true,
  };
  const { user, sent } = openPage(
    `/account/addresses/${id}`,
    [
      { path: "/account", element: <h1>Account</h1> },
      { path: "/account/addresses/:id", Component: AddressFormPage },
    ],
    {
      "GET /me": { id: "6b2a29014ea82c0bfb3e31b3", name, phone },
      "GET /addresses": { items: [address] },
      "GET /pincodes/check/400001": { code: "400001", serviceable: true },
      [`PATCH /addresses/${id}`]: address,
    },
  );
  await user.clear(await screen.findByLabelText(/Landmark/));
  await user.click(screen.getByRole("button", { name: "Save address" }));
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(JSON.parse(sent[0]?.body ?? "")).toMatchObject({ landmark: "" });
});

/** The form for a first address, with the delivery location already chosen. */
function openNewAddress(
  saved: unknown = { ...order.address, id: "6b2a29014ea82c0bfb3e31b4", label: "Home" },
) {
  customerSession.signIn({ accessToken: "token", expiresAt: "2030-01-01T00:00:00.000Z" });
  deliveryLocation.set({ pincode: "400001", area: "Fort" });
  return openPage(
    "/account/addresses/new",
    [
      { path: "/account", element: <h1>Account</h1> },
      { path: "/account/addresses/new", Component: AddressFormPage },
    ],
    {
      "GET /me": { id: "6b2a29014ea82c0bfb3e31b3", name, phone },
      "GET /addresses": { items: [] },
      "GET /pincodes": {
        items: [{ code: "400001", area: "Fort", pin: { lat: 18.9322, lng: 72.8347 } }],
      },
      "GET /pincodes/check/400001": { code: "400001", serviceable: true },
      "GET /pincodes/check/400005": { code: "400005", serviceable: true },
      "POST /addresses": saved,
    },
  );
}

test("zooming the map doesn't place the pin; moving it does, from the chosen area", async () => {
  const { user, sent } = openNewAddress();
  await user.type(await screen.findByLabelText(/House/), "12 Marine Drive");
  const { map, zoomIn, pictures, move } = await openMap();
  pictures("load");
  // Locked, so that scrolling the page over the map never moves the pin.
  move();
  await user.click(unlock());
  await user.click(zoomIn);
  // The map reports where it is once the zoom animation is over.
  await waitFor(() => expect(map.querySelector(".leaflet-zoom-anim")).toBeTruthy());
  await waitFor(() => expect(map.querySelector(".leaflet-zoom-anim")).toBeNull());
  await user.click(screen.getByRole("button", { name: "Save address" }));
  expect(await screen.findByText(/Move the map so the pin is on your door/)).toBeTruthy();
  expect(sent).toEqual([]);

  move();
  await waitFor(() => expect(screen.queryByText(/Move the map so/)).toBeNull());
  await user.click(screen.getByRole("button", { name: "Save address" }));
  await waitFor(() => expect(sent).toHaveLength(1));
  const { location } = JSON.parse(sent[0]?.body ?? "");
  expect(location.lat).toBeCloseTo(18.9322, 3);
  expect(location.lng).toBeCloseTo(72.8347, 2);
});

test("a pin far from the pincode is explained under the map, until the pincode changes", async () => {
  const message = "The pin is 21 km from Fort (400001). Move the map to your door.";
  const { user } = openNewAddress(() =>
    Response.json(
      {
        error: { code: "VALIDATION_FAILED", message, issues: [{ path: "location", message }] },
      },
      { status: 400 },
    ),
  );
  await user.type(await screen.findByLabelText(/House/), "12 Marine Drive");
  const { pictures, move } = await openMap();
  pictures("load");
  await user.click(unlock());
  move();
  await user.click(screen.getByRole("button", { name: "Save address" }));
  expect((await screen.findByRole("alert")).textContent).toBe(message);
  expect(screen.queryByRole("heading", { name: "Account" })).toBeNull();

  await user.type(screen.getByLabelText("Pincode"), "{Backspace}5");
  await waitFor(() => expect(screen.queryByText(message)).toBeNull());
});

test("an address can be named 'Home 2'", async () => {
  const { user } = openNewAddress();
  await user.click(await screen.findByRole("button", { name: "Other" }));
  await user.type(screen.getByLabelText("Name for this address"), "Home 2");
  expect(screen.getByLabelText<HTMLInputElement>("Name for this address").value).toBe("Home 2");
  expect(screen.getByRole("button", { name: "Other" }).getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByRole("button", { name: "Home" }).getAttribute("aria-pressed")).toBe("false");
});

test("without its pictures the map can't be moved, but the phone's position still counts", async () => {
  phoneAt(18.9331, 72.8352, 12);
  const { user, sent } = openNewAddress();
  await user.type(await screen.findByLabelText(/House/), "12 Marine Drive");
  const { pictures, move } = await openMap();
  pictures("error");
  expect(
    screen.getByText("The map didn't load. Check your internet, or use your current location."),
  ).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Set the pin on the map" })).toBeNull();
  move();
  await user.click(screen.getByRole("button", { name: "Save address" }));
  expect(await screen.findByText(/Move the map so the pin is on your door/)).toBeTruthy();
  expect(sent).toEqual([]);

  await user.click(screen.getByRole("button", { name: "Use my current location" }));
  await user.click(screen.getByRole("button", { name: "Save address" }));
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(JSON.parse(sent[0]?.body ?? "").location).toEqual({ lat: 18.9331, lng: 72.8352 });
});

test("a rough position moves the map, but the pin still has to be placed", async () => {
  phoneAt(18.945, 72.825, 4000);
  const { user, sent } = openNewAddress();
  await user.type(await screen.findByLabelText(/House/), "12 Marine Drive");
  const { pictures, move } = await openMap();
  pictures("load");
  await user.click(screen.getByRole("button", { name: "Use my current location" }));
  expect(await screen.findByText(/We can only see roughly where you are/)).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Save address" }));
  expect(await screen.findByText(/Move the map so the pin is on your door/)).toBeTruthy();
  expect(sent).toEqual([]);

  // Still locked: people scroll on from here, and that must not place the pin.
  pictures("load");
  move();
  await user.click(screen.getByRole("button", { name: "Save address" }));
  expect(sent).toEqual([]);

  await user.click(unlock());
  move();
  await waitFor(() => expect(screen.queryByText(/Move the map so/)).toBeNull());
  expect(screen.queryByText(/We can only see roughly/)).toBeNull();
  expect(screen.getByText("Move the map until the pin is on your door.")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Save address" }));
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(JSON.parse(sent[0]?.body ?? "").location.lat).toBeCloseTo(18.945, 3);
});

/** The form behind the login, for a customer whose login ends when they tap Save. */
function openUntilLoggedOut(userId = "6b2a29014ea82c0bfb3e31b3") {
  customerSession.signIn({ accessToken: "token", expiresAt: "2030-01-01T00:00:00.000Z" });
  deliveryLocation.set({ pincode: "400001", area: "Fort" });
  const loggedOut = () => refusal(401, "UNAUTHORIZED", "Please log in again");
  return openPage(
    "/account/addresses/new",
    [
      { path: "/login", element: <h1>Log in</h1> },
      {
        Component: RequireLogin,
        children: [{ path: "/account/addresses/new", Component: AddressFormPage }],
      },
    ],
    {
      "GET /me": { id: userId, name, phone },
      "GET /addresses": { items: [] },
      "GET /pincodes": {
        items: [{ code: "400001", area: "Fort", pin: { lat: 18.9322, lng: 72.8347 } }],
      },
      "GET /pincodes/check/400001": { code: "400001", serviceable: true },
      "POST /addresses": loggedOut,
      "POST /auth/refresh": loggedOut,
    },
  );
}

test("what was typed when the login ended comes back, for the same customer only", async () => {
  sessionStorage.clear();
  phoneAt(18.9331, 72.8352, 12);
  const { user } = openUntilLoggedOut();
  await user.type(await screen.findByLabelText(/House/), "12 Marine Drive");
  await user.click(await screen.findByRole("button", { name: "Use my current location" }));
  await user.click(screen.getByRole("button", { name: "Save address" }));
  expect(await screen.findByRole("heading", { name: "Log in" })).toBeTruthy();

  cleanup();
  queryClient.clear();
  openUntilLoggedOut("6b2a29014ea82c0bfb3e31b9");
  expect((await screen.findByLabelText<HTMLInputElement>(/House/)).value).toBe("");

  cleanup();
  queryClient.clear();
  const { sent } = openUntilLoggedOut();
  expect((await screen.findByLabelText<HTMLInputElement>(/House/)).value).toBe("12 Marine Drive");
  await user.click(screen.getByRole("button", { name: "Save address" }));
  await waitFor(() => expect(sent.some((s) => s.request === "POST /addresses")).toBe(true));
  const saved = sent.find((s) => s.request === "POST /addresses");
  expect(JSON.parse(saved?.body ?? "")).toMatchObject({
    line1: "12 Marine Drive",
    location: { lat: 18.9331, lng: 72.8352 },
  });

  forgetAddressDraft();
  expect(sessionStorage).toHaveLength(0);
});

test("an address already deleted on another device goes without an error", async () => {
  customerSession.signIn({ accessToken: "token", expiresAt: "2030-01-01T00:00:00.000Z" });
  const mom = { ...order.address, id: "a1", label: "Mom", isDefault: true };
  let items = [mom];
  const { user } = openPage("/account", [{ path: "/account", Component: AccountPage }], {
    "GET /me": { id: "6b2a29014ea82c0bfb3e31b3", name, phone },
    "GET /addresses": () => Response.json({ items }),
    "DELETE /addresses/a1": () => refusal(404, "NOT_FOUND", "Address not found"),
  });
  await user.click(await screen.findByRole("button", { name: "Delete Mom" }));
  items = [];
  await user.click(await screen.findByRole("button", { name: "Delete" }));
  expect(await screen.findByText("No saved addresses yet")).toBeTruthy();
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  expect(screen.queryByText("Address not found")).toBeNull();
});
