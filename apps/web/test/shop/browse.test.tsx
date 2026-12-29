import { cleanup, screen, waitFor } from "@testing-library/react";
import { Link, Outlet } from "react-router";
import { beforeEach, expect, test, vi } from "vitest";
import type { Product } from "#shared";
import { cart } from "@/features/shop/cart/cart.ts";
import { AddToCart } from "@/features/shop/catalog/AddToCart.tsx";
import { CategoryPage } from "@/features/shop/catalog/CategoryPage.tsx";
import { ProductPage } from "@/features/shop/catalog/ProductPage.tsx";
import { SearchPage } from "@/features/shop/catalog/SearchPage.tsx";
import { HomePage } from "@/features/shop/home/HomePage.tsx";
import { deliveryLocation } from "@/features/shop/location/location.ts";
import { queryClient } from "@/lib/query.ts";
import { openPage, refusal, settings } from "../render.tsx";

const category = (n: number, name: string, slug: string) => ({
  id: `6b2a29014ea82c0bfb3e31a${n}`,
  name,
  slug,
  image: null,
  sortOrder: n,
  isActive: true,
});
const categories = { items: [category(1, "Fruits", "fruits"), category(2, "Dairy", "dairy")] };

const variant = { id: "v1", label: "1 kg", mrp: 5000, price: 4000, stock: 2, isActive: true };
const apples = {
  id: "p1",
  name: "Apples",
  slug: "apples",
  description: "",
  categoryId: categories.items[0]?.id,
  images: [],
  variants: [variant],
} as unknown as Product;

beforeEach(() => {
  cart.clear();
  deliveryLocation.set({ pincode: "400001", area: "Fort" });
});

test("another category never shows the last one's products under its own name", async () => {
  let asked = 0;
  const { user } = openPage(
    "/c/fruits",
    [
      {
        element: (
          <>
            <Link to="/c/dairy">Go to dairy</Link>
            <Outlet />
          </>
        ),
        children: [{ path: "/c/:slug", Component: CategoryPage }],
      },
    ],
    {
      "GET /categories": categories,
      // Dairy's products never arrive.
      "GET /products": () =>
        ++asked === 1
          ? Response.json({ items: [apples], page: 1, hasMore: false, total: 1 })
          : new Promise(() => {}),
    },
  );
  await screen.findByText("Apples");
  await user.click(screen.getByText("Go to dairy"));
  expect(await screen.findByRole("heading", { name: "Dairy" })).toBeTruthy();
  expect(document.title).toBe("Dairy – AnkitMart");
  expect(screen.queryByText("Apples")).toBeNull();
  expect(screen.queryByText("1 item")).toBeNull();
});

test("a link to a category that's gone says so", async () => {
  openPage("/c/toys", [{ path: "/c/:slug", Component: CategoryPage }], {
    "GET /categories": categories,
    "GET /products": { items: [], page: 1, hasMore: false, total: 0 },
  });
  expect(await screen.findByText("This category isn't available")).toBeTruthy();
});

test("a mistyped product link says the product isn't available", async () => {
  openPage("/p/Apples!", [{ path: "/p/:slug", Component: ProductPage }], {
    "GET /products/Apples!": () => refusal(400, "VALIDATION_FAILED", "Please check the fields"),
    "GET /categories": categories,
    "GET /settings/public": settings,
  });
  expect(await screen.findByText("This product isn't available")).toBeTruthy();
});

test("the home page offers another try when its data can't load", async () => {
  let up = false;
  const { user } = openPage("/", [{ path: "/", Component: HomePage }], {
    "GET /categories": () =>
      up ? Response.json({ items: [categories.items[0]] }) : refusal(404, "NOT_FOUND", "Down"),
    "GET /products": () => refusal(404, "NOT_FOUND", "Down"),
    "GET /banners": { items: [] },
    "GET /settings/public": settings,
  });
  const again = await screen.findByRole("button", { name: "Try again" });
  up = true;
  await user.click(again);
  expect(await screen.findByText("Couldn't load these products.")).toBeTruthy();
});

test("+ stops at the stock and says why", async () => {
  const { user } = openPage(
    "/",
    [{ path: "/", element: <AddToCart product={apples} variant={variant} size="sm" /> }],
    {},
  );
  await user.click(screen.getByRole("button", { name: /Add Apples/ }));
  const more = screen.getByRole("button", { name: /Add one more/ });
  await user.click(more);
  await user.click(more);
  expect(await screen.findByText("Only 2 available")).toBeTruthy();
  await waitFor(() => expect(cart.items()[0]?.qty).toBe(2));
});

test("an area without any product yet says so on the home page", async () => {
  let total = 0;
  const api = {
    "GET /categories": categories,
    "GET /products": () => Response.json({ items: [], page: 1, hasMore: false, total }),
    "GET /banners": { items: [] },
    "GET /settings/public": settings,
  };
  openPage("/", [{ path: "/", Component: HomePage }], api);
  expect(await screen.findByText("Nothing is sold in Fort yet")).toBeTruthy();
  expect(screen.getByText(/adding products for pincode 400001/)).toBeTruthy();
  expect(screen.getByRole("button", { name: "Change location" })).toBeTruthy();
  expect(screen.getByRole("link", { name: /Call the shop/ })).toBeTruthy();

  cleanup();
  queryClient.clear();
  total = 3;
  openPage("/", [{ path: "/", Component: HomePage }], api);
  await waitFor(() => expect(queryClient.isFetching()).toBe(0));
  expect(screen.queryByText("Nothing is sold in Fort yet")).toBeNull();
});

test("a link with a very long search is cut to what the API takes", async () => {
  openPage(`/search?q=${"a".repeat(70)}`, [{ path: "/search", Component: SearchPage }], {
    "GET /categories": categories,
    "GET /products": { items: [], page: 1, hasMore: false, total: 0 },
  });
  await screen.findByText(/No products match/);
  const asked = vi
    .mocked(fetch)
    .mock.calls.map(([request]) => new URL((request as Request).url).searchParams.get("q"))
    .filter(Boolean);
  expect(new Set(asked)).toEqual(new Set(["a".repeat(60)]));
  expect(document.title).toBe(`Search: ${"a".repeat(60)} – AnkitMart`);
});
