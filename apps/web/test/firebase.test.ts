import { expect, test, vi } from "vitest";
import { sendOtp } from "@/lib/firebase.ts";

const download = vi.hoisted(() => ({ fails: true }));
vi.mock("firebase/app", () => ({
  initializeApp: () => {
    if (download.fails)
      throw new TypeError("Failed to fetch dynamically imported module: http://x");
    return {};
  },
}));
vi.mock("firebase/auth", () => ({
  initializeAuth: () => ({ settings: {} }),
  connectAuthEmulator: () => {},
  inMemoryPersistence: {},
  RecaptchaVerifier: class {
    clear() {}
  },
  signInWithPhoneNumber: async () => "sent",
}));

test("when Firebase can't be downloaded it says so plainly, and the next try downloads again", async () => {
  const container = document.createElement("div");
  await expect(sendOtp("+919876543210", container)).rejects.toThrow(
    "Can't connect. Check your internet and try again, or reload the page.",
  );
  download.fails = false;
  expect(await sendOtp("+919876543210", container)).toBe("sent");
});
