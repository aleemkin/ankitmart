import { screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { AccountPage } from "@/features/shop/account/AccountPage.tsx";
import { RequireLogin } from "@/features/shop/auth/RequireLogin.tsx";
import { customerSession } from "@/lib/session.ts";
import { openPage, order, refusal } from "./render.tsx";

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
