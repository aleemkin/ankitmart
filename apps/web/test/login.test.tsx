import { screen } from "@testing-library/react";
import type { ConfirmationResult } from "firebase/auth";
import { expect, test, vi } from "vitest";
import { LoginPage } from "@/features/shop/auth/LoginPage.tsx";
import { confirmOtp } from "@/lib/firebase.ts";
import { openPage } from "./render.tsx";

const WRONG = "That code is wrong. Please check the SMS and try again.";
const failWith = (code: string) =>
  ({ confirm: () => Promise.reject({ code }) }) as unknown as ConfirmationResult;

// Only the SMS is faked: checking the code runs the real function.
vi.mock("@/lib/firebase.ts", async (original) => ({
  ...(await original<typeof import("@/lib/firebase.ts")>()),
  phoneLoginReady: true,
  sendOtp: async () => failWith("auth/invalid-verification-code"),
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
