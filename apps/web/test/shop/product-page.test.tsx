import { fireEvent, screen, waitFor } from "@testing-library/react";
import { Link } from "react-router";
import { beforeEach, expect, test, vi } from "vitest";
import type { Product } from "#shared";
import { cart } from "@/features/shop/cart/cart.ts";
import { ProductCard } from "@/features/shop/catalog/ProductCard.tsx";
import { ProductPage } from "@/features/shop/catalog/ProductPage.tsx";
import { deliveryLocation, locationPrompt } from "@/features/shop/location/location.ts";
import { openPage, refusal, settings } from "../render.tsx";
import { morning, slots } from "./checkout-setup.tsx";

const small = { id: "v1", label: "1 kg", mrp: 15000, price: 12000, stock: 30, isActive: true };
const large = { ...small, id: "v2", label: "5 kg", mrp: 70000, price: 59900, stock: 8 };
const image = (n: number) => ({
  id: `i${n}`,
  sm: `http://x/${n}-sm.webp`,
  lg: `http://x/${n}.webp`,
});
const rice = {
  id: "p1",
  name: "Basmati Rice",
  slug: "basmati-rice",
  description: "",
  categoryId: "c1",
  images: [image(1), image(2)],
  variants: [small, large],
} as unknown as Product;
const inCart = (variant: typeof small) =>
  cart.add({
    productId: rice.id,
    variantId: variant.id,
    slug: rice.slug,
    name: rice.name,
    variantLabel: variant.label,
    price: variant.price,
    mrp: variant.mrp,
    image: null,
  });

beforeEach(() => {
  cart.clear();
  locationPrompt.close();
  deliveryLocation.set({ pincode: "400001", area: "Fort" });
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
});

const open = (path = "/p/basmati-rice", api: Record<string, unknown> = {}) =>
  openPage(
    path,
    [
      {
        path: "/",
        element: (
          <>
            <ProductCard product={rice} />
            <Link to="/p/basmati-rice">A plain link</Link>
          </>
        ),
      },
      { path: "/p/:slug", Component: ProductPage },
    ],
    {
      "GET /products/basmati-rice": rice,
      "GET /categories": { items: [] },
      "GET /settings/public": settings,
      "GET /slots": slots(morning),
      ...api,
    },
  );
const sizeOnCard = () => (screen.getByRole("combobox") as HTMLSelectElement).value;

test("card and product page start with the size that's in the cart", async () => {
  inCart(large);
  const { user } = open("/");
  expect(sizeOnCard()).toBe("v2");
  await user.click(screen.getByText("A plain link"));
  expect(await screen.findByText("Net Qty: 5 kg")).toBeTruthy();

  // Taking the last one out doesn't switch to another size under the finger.
  await user.click(screen.getAllByRole("button", { name: /Remove one/ })[0] as HTMLElement);
  expect(cart.items()).toEqual([]);
  expect(screen.getByText("Net Qty: 5 kg")).toBeTruthy();
});

test("the product page starts with the size shown on the card that was tapped", async () => {
  inCart(small);
  const { user } = open("/");
  await user.selectOptions(screen.getByRole("combobox"), "5 kg");
  await user.click(screen.getByRole("link", { name: "Basmati Rice" }));
  expect(await screen.findByText("Net Qty: 5 kg")).toBeTruthy();
  expect(document.title).toBe("Basmati Rice – AnkitMart");
});

test("× on the full-screen photo stays on the product, with the size picked", async () => {
  const touch = (query: string) => ({ matches: query === "(hover: none)", media: query });
  vi.stubGlobal("matchMedia", touch);
  const { user } = open();
  await user.click(await screen.findByRole("button", { name: /^5 kg/ }));
  await user.click(screen.getByRole("img", { name: "Basmati Rice" }));
  expect(await screen.findByRole("dialog")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Close photos" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(screen.getByText("Net Qty: 5 kg")).toBeTruthy();
});

test("a photo that doesn't load gives way to the basket, and another one still gets its try", async () => {
  open();
  const first = await screen.findByRole("img", { name: "Basmati Rice" });
  fireEvent.error(first);
  expect(screen.queryByRole("img", { name: "Basmati Rice" })).toBeNull();
  expect(screen.getByRole("img", { name: "Basmati Rice, photo 2" })).toBeTruthy();
});

test("a product sold only in another area says so and offers to change the area", async () => {
  let asked = 0;
  const { user } = open("/p/basmati-rice", {
    // First for the customer's pincode, then for any area.
    "GET /products/basmati-rice": () =>
      ++asked === 1 ? refusal(404, "NOT_FOUND", "Not here") : Response.json(rice),
  });
  expect(await screen.findByText("Not sold in Fort (400001)")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Change location" }));
  expect(screen.getByRole("link", { name: "Back to the shop" })).toBeTruthy();
});

test("a product that's gone everywhere isn't said to be sold elsewhere", async () => {
  open("/p/basmati-rice", {
    "GET /products/basmati-rice": () => refusal(404, "NOT_FOUND", "Gone"),
  });
  expect(await screen.findByText("This product isn't available")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Change location" })).toBeNull();
});

test.each([
  [true, "Express delivery", "By Express"],
  [false, undefined, undefined],
])("with every slot off and Express %s, no delivery time is promised", async (on, mark, row) => {
  open("/p/basmati-rice", {
    "GET /slots": slots(),
    "GET /settings/public": { ...settings, expressEnabled: on },
  });
  await screen.findByText("Sold by");
  await waitFor(() => expect(screen.queryByText("Choose a delivery time")).toBeNull());
  expect(screen.queryByText(/time slot you pick/)).toBeNull();
  expect(Boolean(screen.queryByText("Express delivery"))).toBe(Boolean(mark));
  expect(Boolean(screen.queryByText("By Express"))).toBe(Boolean(row));
});
