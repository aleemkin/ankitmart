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

test("a page that can't download without internet isn't called an update", async () => {
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  crash(MISSING);
  expect(await screen.findByText("No internet connection")).toBeTruthy();
  expect(screen.queryByText("AnkitMart was updated")).toBeNull();
});

test("with internet, the same failure means the site was updated", async () => {
  crash(MISSING);
  expect(await screen.findByText("AnkitMart was updated")).toBeTruthy();
});

test("a page that crashes offers a way back to the shop", async () => {
  crash("x is undefined");
  const link = await screen.findByRole("link", { name: "Go to the shop" });
  expect(link.getAttribute("href")).toBe("/");
});
