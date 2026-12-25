import { screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { RequireLogin } from "@/features/shop/auth/RequireLogin.tsx";
import { OFFLINE } from "@/lib/api.ts";
import { customerSession } from "@/lib/session.ts";
import { openPage, refusal } from "../render.tsx";

// Someone who logged in on an earlier visit. Read when session.ts loads, so it comes first.
vi.hoisted(() => localStorage.setItem("am_logged_in", "1"));

test("while the API is down a customer isn't sent to log in again, and can try again", async () => {
  let down = true;
  const { user } = openPage(
    "/account",
    [
      { path: "/login", element: <h1>Log in</h1> },
      {
        Component: RequireLogin,
        children: [{ path: "/account", element: <h1>Account</h1> }],
      },
    ],
    {
      "POST /auth/refresh": () =>
        down
          ? refusal(503, "INTERNAL", "Down")
          : Response.json({ accessToken: "token", expiresAt: "2030-01-01T00:00:00.000Z" }),
    },
  );
  await customerSession.restore();
  expect(await screen.findByText(OFFLINE)).toBeTruthy();
  expect(screen.queryByRole("heading", { name: "Log in" })).toBeNull();

  down = false;
  await user.click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByRole("heading", { name: "Account" })).toBeTruthy();
});
