import { screen } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";

beforeEach(() => {
  // The login note is read when the session is made, as on a page load.
  localStorage.setItem("am_admin_logged_in", "1");
  vi.resetModules();
});

/** Opens the panel as after a reload, with a saved login. */
async function reload(path: string, refresh: () => Response) {
  const { openPage } = await import("../render.tsx");
  const { RequireAdmin } = await import("@/features/admin/layout/AdminLayout.tsx");
  const { AdminLoginPage } = await import("@/features/admin/auth/AdminLoginPage.tsx");
  return openPage(
    path,
    [
      { path: "/admin/login", Component: AdminLoginPage },
      {
        path: "/admin",
        Component: RequireAdmin,
        children: [
          { index: true, element: <h1>Today</h1> },
          { path: "orders", element: <h1>Orders</h1> },
        ],
      },
    ],
    { "POST /admin/auth/refresh": refresh, "POST /admin/auth/login": loggedIn },
  );
}

const loggedIn = () =>
  Response.json({ accessToken: "token", expiresAt: "2030-01-01T00:00:00.000Z" });

test("no signal doesn't look like being logged out", async () => {
  let online = false;
  const { user } = await reload("/admin", () => {
    if (!online) throw new TypeError("Failed to fetch");
    return loggedIn();
  });
  expect(await screen.findByText(/Can't reach AnkitMart/)).toBeTruthy();
  online = true;
  await user.click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByRole("heading", { name: "Today" })).toBeTruthy();
});

test("a saved login is picked up on the login page too", async () => {
  await reload("/admin/login", loggedIn);
  expect(await screen.findByRole("heading", { name: "Today" })).toBeTruthy();
});

test("logging in leads to the page that was asked for", async () => {
  const { user } = await reload("/admin/orders?status=placed", () =>
    Response.json({ error: { code: "UNAUTHENTICATED", message: "Log in" } }, { status: 401 }),
  );
  await user.type(await screen.findByLabelText("Username"), "ankit");
  await user.type(screen.getByLabelText("Password"), "secret-password");
  await user.click(screen.getByRole("button", { name: "Log in" }));
  expect(await screen.findByRole("heading", { name: "Orders" })).toBeTruthy();
});
