import { screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { RouteError } from "@/features/shop/pages/NotFoundPage.tsx";
import { openPage } from "../render.tsx";

afterEach(() => vi.restoreAllMocks());

function Crash({ message }: { message: string }): null {
  throw new TypeError(message);
}

function crash(message: string) {
  vi.spyOn(console, "error").mockImplementation(() => {});
  openPage(
    "/",
    [{ path: "/", element: <Crash message={message} />, ErrorBoundary: RouteError }],
    {},
  );
}

const MISSING = "Failed to fetch dynamically imported module: http://x/Page.js";

test("a page that can't download without internet says so", async () => {
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  crash(MISSING);
  expect(await screen.findByText("No internet connection")).toBeTruthy();
});

test.each([MISSING, "Unable to preload CSS for /assets/Page.css"])(
  "with internet, it names no reason that may be untrue: %s",
  async (message) => {
    crash(message);
    expect(await screen.findByText("This page didn't load")).toBeTruthy();
    expect(screen.getByText("Check your internet, then reload the page.")).toBeTruthy();
    expect(screen.queryByText(/updated/)).toBeNull();
  },
);

test("a page that crashes offers a way back to the shop", async () => {
  crash("x is undefined");
  const link = await screen.findByRole("link", { name: "Go to the shop" });
  expect(link.getAttribute("href")).toBe("/");
});
