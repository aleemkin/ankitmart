import { screen, waitFor, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { ShopLayout } from "@/features/shop/layout/ShopLayout.tsx";
import { openPage, settings } from "../render.tsx";

vi.stubGlobal("scrollTo", () => {});

const category = (n: number, name: string, slug: string) => ({
  id: `6b2a29014ea82c0bfb3e31a${n}`,
  name,
  slug,
  image: null,
  sortOrder: n,
  isActive: true,
});

const open = (path: string) =>
  openPage(path, [{ path: "*", Component: ShopLayout }], {
    "GET /settings/public": settings,
    "GET /categories": { items: [category(1, "Fruits", "fruits"), category(2, "Dairy", "dairy")] },
    "GET /pincodes": { items: [] },
  });

// The location dialog hides the page behind it from screen readers, hence `hidden`.
const bar = () => screen.findByRole("navigation", { name: "Browse categories", hidden: true });
const current = async () =>
  within(await bar())
    .getAllByRole("link", { hidden: true })
    .filter((link) => link.hasAttribute("aria-current"))
    .map((link) => link.textContent);

test("the category row marks the open category, and switches to another", async () => {
  open("/");
  await waitFor(async () => expect(await current()).toEqual(["All"]));
  within(await bar())
    .getByText("Dairy")
    .click();
  await waitFor(async () => expect(await current()).toEqual(["Dairy"]));
});

test("the category row stays off pages that aren't for browsing categories", async () => {
  open("/orders");
  await screen.findAllByText(/AnkitMart/i);
  expect(screen.queryByRole("navigation", { name: "Browse categories", hidden: true })).toBeNull();
});
