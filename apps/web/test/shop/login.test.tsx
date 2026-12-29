import { fireEvent, screen } from "@testing-library/react";
import type { ConfirmationResult } from "firebase/auth";
import { expect, test, vi } from "vitest";
import { LoginPage } from "@/features/shop/auth/LoginPage.tsx";
import { RequireLogin } from "@/features/shop/auth/RequireLogin.tsx";
import { useMe } from "@/features/shop/queries.ts";
import { confirmOtp, sendOtp } from "@/lib/firebase.ts";
import { customerSession } from "@/lib/session.ts";
import { openPage, refusal, settings } from "../render.tsx";

const WRONG = "That code is wrong. Please check the SMS and try again.";
const failWith = (code: string) =>
  ({ confirm: () => Promise.reject({ code }) }) as unknown as ConfirmationResult;

// Only the SMS is faked: checking the code runs the real function.
vi.mock("@/lib/firebase.ts", async (original) => ({
  ...(await original<typeof import("@/lib/firebase.ts")>()),
  phoneLoginReady: true,
  sendOtp: vi.fn(async () => failWith("auth/invalid-verification-code")),
}));
// jsdom doesn't lay out pages; the code boxes ask what is on screen.
document.elementFromPoint ??= () => null;

test("changing the number clears the error about the old code", async () => {
  const { user } = openPage("/login", [{ path: "/login", Component: LoginPage }], {});
  await user.type(screen.getByLabelText("Mobile number"), "9876543210");
  await user.click(screen.getByRole("button", { name: "Send code" }));
  await user.type(await screen.findByLabelText("6-digit code"), "123456");
  expect(await screen.findByText(WRONG)).toBeTruthy();

  await user.click(screen.getByRole("button", { name: "Change number" }));
  expect(await screen.findByLabelText("Mobile number")).toBeTruthy();
  expect(screen.queryByText(WRONG)).toBeNull();
});

test("an unknown problem with checking the code isn't called a problem with sending it", async () => {
  await expect(confirmOtp(failWith("auth/internal-error"), "123456")).rejects.toThrow(
    "Couldn't check the code. Please try again.",
  );
});

/** Opens the code step. As with Firebase, the right code works only once. */
async function enterCode(login: (body: string) => Response) {
  const confirm = vi
    .fn()
    .mockResolvedValueOnce({ user: { getIdToken: async () => "proof" } })
    .mockRejectedValue({ code: "auth/code-expired" });
  vi.mocked(sendOtp).mockResolvedValueOnce({ confirm } as unknown as ConfirmationResult);
  const page = openPage(
    "/login",
    [
      { path: "/", element: <h1>Home</h1> },
      { path: "/login", Component: LoginPage },
    ],
    { "GET /settings/public": settings, "POST /auth/firebase": login },
  );
  await page.user.type(screen.getByLabelText("Mobile number"), "9876543210");
  await page.user.click(screen.getByRole("button", { name: "Send code" }));
  await page.user.type(await screen.findByLabelText("6-digit code"), "123456");
  return page;
}

test("a blocked customer who is told to call the shop gets the number", async () => {
  await enterCode(() => refusal(403, "ACCOUNT_BLOCKED", "Your account is blocked."));
  expect(await screen.findByText("Your account is blocked.")).toBeTruthy();
  const call = await screen.findByRole("link", { name: /Call the shop/ });
  expect(call.getAttribute("href")).toBe(`tel:${settings.shopPhone}`);
});

test("after a server error, Log in works again with the same code", async () => {
  let down = true;
  const { user, sent } = await enterCode(() =>
    down
      ? refusal(500, "INTERNAL", "Something went wrong. Please try again.")
      : Response.json({
          accessToken: "token",
          expiresAt: "2030-01-01T00:00:00.000Z",
          needsName: false,
          user: { id: "6b2a29014ea82c0bfb3e31b3", name: "Asha", phone: "+919876543210" },
        }),
  );
  expect(await screen.findByText("Something went wrong. Please try again.")).toBeTruthy();

  down = false;
  await user.click(screen.getByRole("button", { name: "Log in" }));
  expect(await screen.findByRole("heading", { name: "Home" })).toBeTruthy();
  expect(sent.map((s) => JSON.parse(s.body).idToken)).toEqual(["proof", "proof"]);
  customerSession.clear();
});

test.each([
  ["919876543210", "9876543210"],
  ["09876543210", "9876543210"],
  ["+91 98765 43210", "9876543210"],
  ["9198765432", "9198765432"],
])("a pasted number %s becomes %s", (pasted, kept) => {
  openPage("/login", [{ path: "/login", Component: LoginPage }], {});
  const input = screen.getByLabelText<HTMLInputElement>("Mobile number");
  fireEvent.change(input, { target: { value: pasted } });
  expect(input.value).toBe(kept);
});

test("after a wrong code the next one can be typed at once", async () => {
  const { user } = openPage("/login", [{ path: "/login", Component: LoginPage }], {});
  await user.type(screen.getByLabelText("Mobile number"), "9876543210");
  await user.click(screen.getByRole("button", { name: "Send code" }));
  const code = await screen.findByLabelText<HTMLInputElement>("6-digit code");
  await user.type(code, "123456");
  expect(await screen.findByText(WRONG)).toBeTruthy();
  expect(document.activeElement).toBe(code);
  await user.keyboard("65");
  expect(code.value).toBe("65");
});

const ENDED = "You've been logged out. Please log in again.";
const askToLogIn = () => {
  customerSession.signIn({ accessToken: "old", expiresAt: "2030-01-01T00:00:00.000Z" });
  openPage(
    "/account",
    [
      { path: "/login", Component: LoginPage },
      { Component: RequireLogin, children: [{ path: "/account", element: <AskMe /> }] },
    ],
    {
      "GET /me": () => refusal(401, "UNAUTHORIZED", "Please log in again"),
      "POST /auth/refresh": () => refusal(401, "UNAUTHORIZED", "Please log in again"),
    },
  );
};
const AskMe = () => {
  useMe();
  return null;
};

test("someone whose login ended by itself is told why they're asked to log in", async () => {
  askToLogIn();
  expect(await screen.findByText(ENDED)).toBeTruthy();
});

test("a visitor, or someone who logged out, isn't told that", async () => {
  customerSession.clear();
  openPage("/login", [{ path: "/login", Component: LoginPage }], {});
  expect(await screen.findByLabelText("Mobile number")).toBeTruthy();
  expect(screen.queryByText(ENDED)).toBeNull();
});
