import { screen, waitFor, within } from "@testing-library/react";
import { Link, type RouteObject } from "react-router";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { AdminProduct } from "#shared";
import { ProductFormPage } from "@/features/admin/products/ProductFormPage.tsx";
import { ProductsPage } from "@/features/admin/products/ProductsPage.tsx";
import { openPage, refusal } from "../render.tsx";

const id = (n: number) => `6b2a29014ea82c0bfb3e31b${n}`;
const size = { id: id(7), label: "1 kg", mrp: 3000, price: 2800, stock: 30, isActive: true };
const salt: AdminProduct = {
  id: id(5),
  name: "Salt",
  slug: "salt",
  description: "",
  categoryId: id(6),
  images: [],
  variants: [size],
  pincodes: ["400001"],
  revision: 3,
  isActive: true,
  createdAt: "2026-12-21T10:00:00.000Z",
  updatedAt: "2026-12-21T10:00:00.000Z",
};
/** The product as the shop has it now. */
let saved: AdminProduct;
beforeEach(() => {
  saved = salt;
});
afterEach(() => vi.restoreAllMocks());

const lost = () => refusal(500, "INTERNAL", "Something went wrong. Please try again.");
const changedElsewhere =
  "This product has changed since you opened this page. Reload to see it, then make your change again.";

const PRODUCT = `/admin/products/${salt.id}`;
const STOCK = `${PRODUCT}/variants/${size.id}/stock`;
const routes: RouteObject[] = [
  { path: "/admin/products", Component: ProductsPage },
  { path: "/admin/products/:id", Component: ProductFormPage },
  { path: "/", element: <Link to="/admin/products">All</Link> },
];
const open = (path: string, api: Record<string, unknown> = {}) =>
  openPage(path, routes, {
    [`GET ${PRODUCT}`]: () => Response.json(saved),
    "GET /admin/products": () =>
      Response.json({ items: [saved], page: 1, pageSize: 20, total: 1, hasMore: false }),
    "GET /admin/categories": {
      items: [
        { id: id(6), name: "Staples", slug: "staples", image: null, sortOrder: 0, isActive: true },
      ],
    },
    "GET /admin/pincodes": { items: [{ code: "400001", area: "Fort", isActive: true, pin: null }] },
    ...api,
  });
const button = (name: string) => screen.getByRole<HTMLButtonElement>("button", { name });

test("units added again after a lost answer are refused, not added twice", async () => {
  let tries = 0;
  const { user, sent } = open(PRODUCT, {
    [`POST ${STOCK}`]: () => {
      tries++;
      saved = { ...salt, variants: [{ ...size, stock: 40 }] };
      return tries === 1
        ? lost()
        : refusal(409, "CONFLICT", "The stock is 40 now, not 30. Check it and try again.");
    },
  });
  await user.click(await screen.findByRole("button", { name: "Change stock" }));
  await user.type(screen.getByLabelText("Units"), "10");
  await user.click(button("Add 10"));
  // The real number is on screen after the error too.
  expect(await screen.findByText(/^40 can be ordered now/)).toBeTruthy();

  await user.click(button("Add 10"));
  expect(
    await screen.findByText("The stock is 40 now, not 30. Check it and try again."),
  ).toBeTruthy();
  expect(sent.map((s) => JSON.parse(s.body))).toEqual([
    { change: 10, expectedStock: 30 },
    { change: 10, expectedStock: 30 },
  ]);
  const units = screen.getByLabelText<HTMLInputElement>("Units");
  await waitFor(() => expect(units.value).toBe(""));

  // Typed anew, the units are for the stock that is shown now.
  await user.type(units, "5");
  await user.click(button("Remove 5"));
  await waitFor(() => expect(sent).toHaveLength(3));
  expect(JSON.parse(sent[2]?.body ?? "")).toEqual({ change: -5, expectedStock: 40 });
});

test("a barcode typed as units can't be added", async () => {
  const { user } = open(PRODUCT);
  await user.click(await screen.findByRole("button", { name: "Change stock" }));
  await user.type(screen.getByLabelText("Units"), "8901");
  expect(button("Add 8901").disabled).toBe(false);
  await user.type(screen.getByLabelText("Units"), "23");
  expect(screen.getByText("You can add at most 10,000 units at a time")).toBeTruthy();
  expect(button("Add 890123").disabled).toBe(true);
});

test("a product changed on another device is reloaded before it's saved over", async () => {
  const { user, sent } = open(PRODUCT, {
    [`PUT ${PRODUCT}`]: (body: string) =>
      JSON.parse(body).revision === saved.revision
        ? Response.json(saved)
        : refusal(409, "CONFLICT", changedElsewhere),
  });
  await user.type(await screen.findByLabelText(/^Description/), "Fine");
  saved = { ...salt, revision: 4, isActive: false, variants: [{ ...size, price: 2700 }] };
  await user.click(button("Save changes"));
  expect(await screen.findByText(changedElsewhere)).toBeTruthy();
  expect(screen.queryByText("Product saved")).toBeNull();

  await user.click(button("Reload"));
  await waitFor(() => expect(screen.queryByText(changedElsewhere)).toBeNull());
  expect(screen.getByLabelText<HTMLInputElement>("Price (₹)").value).toBe("27");
  expect(screen.getByLabelText<HTMLInputElement>(/^Description/).value).toBe("");
  await user.type(screen.getByLabelText(/^Description/), "Fine");
  await user.click(button("Save changes"));
  expect(await screen.findByText("Product saved")).toBeTruthy();
  expect(JSON.parse(sent[1]?.body ?? "")).toMatchObject({ revision: 4, isActive: false });
});

test("saving again after a lost answer counts as saved", async () => {
  let tries = 0;
  const { user } = open(PRODUCT, {
    [`PUT ${PRODUCT}`]: (body: string) => {
      if (++tries > 1) return refusal(409, "CONFLICT", changedElsewhere);
      const { name, variants } = JSON.parse(body);
      const added = { ...variants[1], id: id(8) };
      saved = { ...salt, name: name.trim(), revision: 4, variants: [size, added] };
      return lost();
    },
  });
  await user.type(await screen.findByLabelText("Name"), " fine ");
  await user.click(button("Add a size"));
  const added = within(screen.getByRole("group", { name: "Size 2" }));
  await user.type(added.getByLabelText("Size"), "2 kg");
  await user.type(added.getByLabelText("MRP (₹)"), "60");
  await user.type(added.getByLabelText("Price (₹)"), "55");
  await user.type(added.getByLabelText("Starting stock"), "7");
  await user.click(button("Save changes"));
  expect(await screen.findByText(/Something went wrong/)).toBeTruthy();
  await user.click(button("Save changes"));
  expect(await screen.findByText("Product saved")).toBeTruthy();
  expect(screen.queryByText(changedElsewhere)).toBeNull();
  // The new size is a saved one now.
  expect(screen.getAllByRole("button", { name: "Change stock" })).toHaveLength(2);
});

test("what the API refuses turns red at its own field", async () => {
  const issues = [
    { path: "slug", message: "This link name is already used by another product" },
    { path: "variants.0.label", message: "This product already has this size" },
  ];
  const { user } = open(PRODUCT, {
    [`PUT ${PRODUCT}`]: () =>
      Response.json(
        { error: { code: "VALIDATION_FAILED", message: "Please check", issues } },
        { status: 400 },
      ),
  });
  await user.type(await screen.findByLabelText("Name"), "s");
  expect(screen.getByText(`${location.host}/p/salt. Changing it breaks old links.`)).toBeTruthy();
  await user.click(button("Save changes"));
  for (const { message } of issues) expect(await screen.findByText(message)).toBeTruthy();
  expect(screen.getByLabelText("Link name").getAttribute("aria-invalid")).toBe("true");
  expect(screen.getByLabelText("Size").getAttribute("aria-invalid")).toBe("true");
});

test("prices and starting stock have a highest value, also for a scanned barcode", async () => {
  const { user, sent } = open(PRODUCT);
  await user.click(await screen.findByRole("button", { name: "Add a size" }));
  const added = within(screen.getByRole("group", { name: "Size 2" }));
  await user.type(added.getByLabelText("Size"), "2 kg");
  for (const box of ["MRP (₹)", "Price (₹)", "Starting stock"])
    await user.type(added.getByLabelText(box), "8901234567890123");
  await user.click(button("Save changes"));
  expect(await added.findByText("Enter an MRP up to ₹1,00,000")).toBeTruthy();
  expect(added.getByText("Enter a price up to ₹1,00,000")).toBeTruthy();
  expect(added.getByText("Enter at most 10,000 units")).toBeTruthy();
  expect(sent).toEqual([]);
});

test("renaming a saved size says what it does to customers' carts", async () => {
  const { user } = open(PRODUCT);
  const label = await screen.findByLabelText("Size");
  expect(screen.queryByText(/customers' carts/)).toBeNull();
  await user.type(label, "s");
  expect(screen.getByText(/This also changes it in customers' carts/)).toBeTruthy();
});

test("a link to a product that doesn't exist leads back to the list", async () => {
  open("/admin/products/abc", {
    "GET /admin/products/abc": () =>
      refusal(400, "VALIDATION_FAILED", "Please check the highlighted fields"),
  });
  expect(await screen.findByText("This product isn't in the list.")).toBeTruthy();
  expect(screen.getByRole("link", { name: "All products" }).getAttribute("href")).toBe(
    "/admin/products",
  );
  expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
});

test("the way back from a product keeps the search and the category", async () => {
  const { user } = open("/admin/products");
  await user.type(await screen.findByLabelText("Search products"), "sal");
  await user.selectOptions(await screen.findByLabelText("Category"), "Staples");
  await user.click(await screen.findByRole("link", { name: /Salt/ }));
  await user.click(await screen.findByRole("link", { name: "Products" }));
  expect((await screen.findByLabelText<HTMLInputElement>("Search products")).value).toBe("sal");
  await waitFor(() =>
    expect(screen.getByLabelText<HTMLSelectElement>("Category").value).toBe(id(6)),
  );
});

test("the list says which sizes customers can't buy", async () => {
  const variants = [
    { ...size, stock: 0 },
    { ...size, id: id(8), label: "2 kg", stock: 2 },
    { ...size, id: id(9), label: "5 kg", stock: 0, isActive: false },
  ];
  saved = { ...salt, variants };
  open("/admin/products");
  const row = await screen.findByRole("link", { name: /Salt/ });
  expect(within(row).getAllByText("Out of stock")).toHaveLength(1);
  expect(row.textContent).toContain("1 kg ₹28 · Out of stock");
  expect(row.textContent).toContain("2 kg ₹28 · 2 left");
});

test("a hidden product isn't marked as out of stock", async () => {
  saved = { ...salt, isActive: false, variants: [{ ...size, stock: 0 }] };
  open("/admin/products");
  const row = await screen.findByRole("link", { name: /Salt/ });
  expect(row.textContent).toContain("0 left");
});
