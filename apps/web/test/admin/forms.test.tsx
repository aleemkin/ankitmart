import { screen, waitFor } from "@testing-library/react";
import { Link, type RouteObject } from "react-router";
import { afterEach, expect, test, vi } from "vitest";
import type { AdminProduct } from "#shared";
import { ProductFormPage } from "@/features/admin/products/ProductFormPage.tsx";
import { SettingsPage } from "@/features/admin/settings/SettingsPage.tsx";
import { parseRupees } from "@/features/admin/ui.tsx";
import { openPage, settings } from "../render.tsx";

const id = (n: number) => `6b2a29014ea82c0bfb3e31b${n}`;
const AT = "2026-12-21T10:00:00.000Z";
const product: AdminProduct = {
  id: id(5),
  name: "Salt",
  slug: "salt",
  description: "",
  categoryId: id(6),
  images: [],
  variants: [{ id: id(7), label: "1 kg", mrp: 3000, price: 2800, stock: 5, isActive: true }],
  pincodes: ["400001"],
  revision: 0,
  isActive: true,
  createdAt: AT,
  updatedAt: AT,
};
const category = { name: "Staples", slug: "staples", image: null, sortOrder: 0, isActive: true };
const api = {
  [`GET /admin/products/${product.id}`]: product,
  "POST /admin/products": product,
  "GET /admin/categories": { items: [{ id: id(6), ...category }] },
  "GET /admin/pincodes": { items: [{ code: "400001", area: "Fort", isActive: true, pin: null }] },
  "GET /admin/settings": settings,
  "PATCH /admin/settings": settings,
};

const withLink = (Form: () => React.ReactNode) => () => (
  <>
    <Link to="/elsewhere">Elsewhere</Link>
    <Form />
  </>
);
const routes: RouteObject[] = [
  { path: "/admin/products/:id", Component: withLink(ProductFormPage) },
  { path: "/admin/products/new", Component: withLink(ProductFormPage) },
  { path: "/admin/settings", Component: withLink(SettingsPage) },
  { path: "/elsewhere", element: <h1>Another page</h1> },
];
const answerLeaving = (leave: boolean) => vi.spyOn(window, "confirm").mockReturnValue(leave);
afterEach(() => vi.restoreAllMocks());

test("a refused product shows everything that is wrong at once, and scrolls to the first", async () => {
  const scroll = vi.spyOn(Element.prototype, "scrollIntoView");
  const { user, sent } = openPage(`/admin/products/${product.id}`, routes, api);
  const name = await screen.findByLabelText("Name");
  await user.clear(name);
  await user.clear(screen.getByLabelText("MRP (₹)"));
  await user.click(screen.getByRole("button", { name: "None" }));
  await user.click(screen.getByRole("button", { name: "Save changes" }));

  expect(await screen.findByText("Not saved. Please check the fields marked in red.")).toBeTruthy();
  expect(screen.getByText("Enter a name")).toBeTruthy();
  expect(screen.getByText("Enter the MRP in ₹")).toBeTruthy();
  expect(screen.getByText("Choose at least one pincode")).toBeTruthy();
  // Not a second, false error because the MRP is missing.
  expect(screen.getByLabelText("Price (₹)").getAttribute("aria-invalid")).toBeNull();
  await waitFor(() => expect(scroll.mock.instances[0]).toBe(name));
  expect(sent).toEqual([]);
});

test("leaving a changed product asks first; an unchanged one just closes", async () => {
  const confirm = answerLeaving(false);
  const { user } = openPage(`/admin/products/${product.id}`, routes, api);
  await user.type(await screen.findByLabelText("Name"), " fine");
  await user.click(screen.getByRole("link", { name: "Elsewhere" }));
  expect(confirm).toHaveBeenCalledWith("Leave without saving? Your changes will be lost.");
  expect(screen.getByLabelText<HTMLInputElement>("Name").value).toBe("Salt fine");
  // The app reads this before its own button closes the website.
  expect(document.documentElement.dataset.unsaved).toBe("true");

  confirm.mockClear();
  await user.type(screen.getByLabelText("Name"), "{Backspace>5/}");
  await user.click(screen.getByRole("link", { name: "Elsewhere" }));
  expect(await screen.findByText("Another page")).toBeTruthy();
  expect(confirm).not.toHaveBeenCalled();
  expect(document.documentElement.dataset.unsaved).toBeUndefined();
});

test("a new product opens after it's saved, without asking about unsaved changes", async () => {
  const confirm = answerLeaving(false);
  const { user, sent } = openPage("/admin/products/new", routes, api);
  await user.type(await screen.findByLabelText("Name"), "Salt");
  await user.selectOptions(screen.getByLabelText("Category"), "Staples");
  await user.type(screen.getByLabelText("Size"), "1 kg");
  await user.type(screen.getByLabelText("MRP (₹)"), "30");
  await user.type(screen.getByLabelText("Price (₹)"), "28");
  // A product nobody can buy isn't added by overlooking one box.
  await user.click(screen.getByRole("button", { name: "Add product" }));
  expect(await screen.findByText("Enter how many you have, or 0")).toBeTruthy();
  expect(sent).toEqual([]);
  await user.type(screen.getByLabelText("Starting stock"), "0");
  await user.click(screen.getByRole("button", { name: "Add product" }));
  expect(await screen.findByRole("button", { name: "Save changes" })).toBeTruthy();
  expect(confirm).not.toHaveBeenCalled();
});

test("settings ask before leaving until they're saved", async () => {
  const confirm = answerLeaving(false);
  const { user } = openPage("/admin/settings", routes, api);
  await user.type(await screen.findByLabelText("Shop name"), " Fort");
  await user.click(screen.getByRole("link", { name: "Elsewhere" }));
  expect(confirm).toHaveBeenCalledTimes(1);

  await user.click(screen.getByRole("button", { name: "Save settings" }));
  expect(await screen.findByText("Settings saved")).toBeTruthy();
  await user.click(screen.getByRole("link", { name: "Elsewhere" }));
  expect(await screen.findByText("Another page")).toBeTruthy();
  expect(confirm).toHaveBeenCalledTimes(1);
});

test("rupees can be typed the way the shop writes them", () => {
  expect(parseRupees("₹1,200")).toBe(120000);
  expect(parseRupees("1,20,000.50")).toBe(12000050);
  expect(parseRupees("₹ 1 200")).toBe(120000);
  expect(parseRupees("49.5")).toBe(4950);
  // A long barcode stays a whole number, for the message about the highest price.
  expect(parseRupees("8901234567890123456")).toBe(Number.MAX_SAFE_INTEGER);
  for (const wrong of ["", "₹", "49,50", "49 50", "1,2345", "abc", "-5"])
    expect(parseRupees(wrong)).toBeNull();
});
