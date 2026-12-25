import { fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { AccountPage } from "@/features/shop/account/AccountPage.tsx";
import { AddressFormPage } from "@/features/shop/account/AddressFormPage.tsx";
import { RequireLogin } from "@/features/shop/auth/RequireLogin.tsx";
import { deliveryLocation } from "@/features/shop/location/location.ts";
import { OFFLINE } from "@/lib/api.ts";
import { customerSession } from "@/lib/session.ts";
import { openPage, order, refusal } from "../render.tsx";

const { name, phone } = order.address;

/** The account page of a logged-in customer, in the same place as on the real site. */
function openAccount(logout: unknown) {
  customerSession.signIn({ accessToken: "token", expiresAt: "2030-01-01T00:00:00.000Z" });
  return openPage(
    "/account",
    [
      { path: "/", element: <h1>Home</h1> },
      { path: "/login", element: <h1>Log in</h1> },
      { Component: RequireLogin, children: [{ path: "/account", Component: AccountPage }] },
    ],
    {
      "GET /me": { id: "6b2a29014ea82c0bfb3e31b3", name, phone },
      "GET /addresses": { items: [] },
      "POST /auth/logout": logout,
    },
  );
}

test("logging out says so and opens the home page", async () => {
  const { user, sent } = openAccount({});
  await user.click(await screen.findByRole("button", { name: "Log out" }));
  expect(await screen.findByText("You're logged out")).toBeTruthy();
  expect(await screen.findByRole("heading", { name: "Home" })).toBeTruthy();
  expect(customerSession.status).toBe("out");
  expect(sent.map((s) => s.request)).toEqual(["POST /auth/logout"]);
});

test("a failed request still logs out in this browser", async () => {
  const { user } = openAccount(() => refusal(500, "INTERNAL", "Something went wrong"));
  await user.click(await screen.findByRole("button", { name: "Log out" }));
  expect(await screen.findByText("You're logged out")).toBeTruthy();
  expect(await screen.findByRole("heading", { name: "Home" })).toBeTruthy();
  expect(customerSession.status).toBe("out");
  expect(screen.queryByText("Something went wrong")).toBeNull();
});

test("logging out works while the phone is offline", async () => {
  const { user } = openAccount(() => {
    throw new TypeError("Failed to fetch");
  });
  const button = await screen.findByRole("button", { name: "Log out" });
  window.dispatchEvent(new Event("offline"));
  try {
    await user.click(button);
    expect(await screen.findByText("You're logged out")).toBeTruthy();
    expect(customerSession.status).toBe("out");
  } finally {
    window.dispatchEvent(new Event("online"));
  }
});

test("offline, saving fails at once and says why, instead of being sent later", async () => {
  const { user } = openAccount({});
  await user.click(await screen.findByRole("button", { name: "Edit" }));
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("Failed to fetch")));
  window.dispatchEvent(new Event("offline"));
  try {
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText(OFFLINE)).toBeTruthy();
  } finally {
    window.dispatchEvent(new Event("online"));
  }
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
  const zoomIn = await screen.findByRole("button", { name: "Zoom in" });
  const map = zoomIn.closest(".leaflet-container") as HTMLElement;
  await user.click(zoomIn);
  // The map reports where it is once the zoom animation is over.
  await waitFor(() => expect(map.querySelector(".leaflet-zoom-anim")).toBeTruthy());
  await waitFor(() => expect(map.querySelector(".leaflet-zoom-anim")).toBeNull());
  await user.click(screen.getByRole("button", { name: "Save address" }));
  expect(await screen.findByText(/Move the map so the pin is on your door/)).toBeTruthy();
  expect(sent).toEqual([]);

  fireEvent.focus(map);
  fireEvent.keyDown(map, { key: "ArrowRight", keyCode: 39 });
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
  const zoomIn = await screen.findByRole("button", { name: "Zoom in" });
  const map = zoomIn.closest(".leaflet-container") as HTMLElement;
  fireEvent.focus(map);
  fireEvent.keyDown(map, { key: "ArrowRight", keyCode: 39 });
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
