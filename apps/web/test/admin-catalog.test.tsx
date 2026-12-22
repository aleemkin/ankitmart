import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import type { AdminProduct, Banner, UploadResult } from "#shared";
import { BannersPage } from "@/features/admin/catalog/BannersPage.tsx";
import { PincodesPage } from "@/features/admin/catalog/PincodesPage.tsx";
import { ProductFormPage } from "@/features/admin/catalog/ProductFormPage.tsx";
import { adminKeys } from "@/features/admin/queries.ts";
import { adminApi } from "@/lib/api.ts";
import { queryClient } from "@/lib/query.ts";
import { openPage } from "./render.tsx";

const id = (n: number) => `6b2a29014ea82c0bfb3e31b${n}`;
const imageId = (kind: string, n: number) => `${kind}/00000000-0000-0000-0000-00000000000${n}`;
const picture = (n: number) => ({
  id: imageId("banner", n),
  url: `http://localhost:4000/media/${n}.webp`,
});

/** Uploads that finish when the test says so. (Vitest can't send a jsdom file through `fetch`.) */
function holdUploads() {
  const finish: ((result: UploadResult) => void)[] = [];
  const upload = () => new Promise<UploadResult>((resolve) => finish.push(resolve));
  vi.spyOn(adminApi, "upload").mockImplementation(upload as typeof adminApi.upload);
  return finish;
}
afterEach(() => vi.restoreAllMocks());
const png = (name: string) => new File(["x"], name, { type: "image/png" });

// Saved before positions were kept apart: the last two share one.
const banners: Banner[] = [0, 1, 1].map((sortOrder, n) => ({
  id: id(n),
  image: picture(n),
  sortOrder,
  isActive: true,
}));

const product: AdminProduct = {
  id: id(5),
  name: "Salt",
  slug: "salt",
  description: "",
  categoryId: id(6),
  images: [],
  variants: [{ id: id(7), label: "1 kg", mrp: 3000, price: 2800, stock: 5, isActive: true }],
  pincodes: ["400001"],
  isActive: true,
  createdAt: "2026-12-21T10:00:00.000Z",
  updatedAt: "2026-12-21T10:00:00.000Z",
};

const openBanners = (api: Record<string, unknown> = {}) =>
  openPage("/", [{ path: "/", Component: BannersPage }], {
    "GET /admin/banners": { items: banners },
    ...api,
  });

const openProduct = (api: Record<string, unknown> = {}) =>
  openPage(
    `/admin/products/${product.id}`,
    [{ path: "/admin/products/:id", Component: ProductFormPage }],
    {
      [`GET /admin/products/${product.id}`]: product,
      [`PUT /admin/products/${product.id}`]: product,
      "GET /admin/categories": {
        items: [
          {
            id: id(6),
            name: "Staples",
            slug: "staples",
            image: null,
            sortOrder: 0,
            isActive: true,
          },
        ],
      },
      "GET /admin/pincodes": {
        items: [{ code: "400001", area: "Fort", isActive: true, pin: null }],
      },
      ...api,
    },
  );

test("a banner has no title, and is moved by picking its place in the list", async () => {
  const { user, sent } = openBanners({ [`PUT /admin/banners/${id(2)}`]: banners[2] });
  await user.click(await screen.findByRole("button", { name: /Position 3/ }));
  const dialog = within(await screen.findByRole("dialog"));
  expect(dialog.queryByLabelText(/Title/)).toBeNull();
  const position = dialog.getByLabelText<HTMLSelectElement>("Position");
  expect(position.value).toBe("2");
  expect(position.options).toHaveLength(3);

  await user.selectOptions(position, "0");
  await user.click(dialog.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(JSON.parse(sent[0]?.body ?? "")).toEqual({
    imageId: imageId("banner", 2),
    sortOrder: 0,
    isActive: true,
  });
});

test("a new banner goes last, and needs a picture and dates in order", async () => {
  const { user, sent } = openBanners();
  await user.click(await screen.findByRole("button", { name: "Add banner" }));
  const dialog = within(await screen.findByRole("dialog"));
  expect(dialog.getByLabelText<HTMLSelectElement>("Position").value).toBe("3");
  await user.type(dialog.getByLabelText(/Show from/), "2026-12-25");
  await user.type(dialog.getByLabelText(/Show until/), "2026-12-24");
  await user.click(dialog.getByRole("button", { name: "Save" }));
  expect(await dialog.findByText("Choose a picture")).toBeTruthy();
  expect(sent).toEqual([]);
});

test("a form can't be saved with the old picture while the new one uploads", async () => {
  const finish = holdUploads();
  const { user } = openBanners();
  await user.click(await screen.findByRole("button", { name: /Position 1/ }));
  const dialog = within(await screen.findByRole("dialog"));
  await user.upload(dialog.getByLabelText("Picture"), png("new.png"));
  const save = await dialog.findByRole<HTMLButtonElement>("button", { name: "Uploading…" });
  expect(save.disabled).toBe(true);
  finish[0]?.(picture(9));
  expect(await dialog.findByRole("button", { name: "Save" })).toBeTruthy();
});

test("a product can be saved after fixing what was wrong with its pincodes", async () => {
  const { user, sent } = openProduct();
  await user.click(await screen.findByRole("button", { name: "None" }));
  await user.click(screen.getByRole("button", { name: "Save changes" }));
  expect(await screen.findByText("Choose at least one pincode")).toBeTruthy();

  await user.click(screen.getByRole("button", { name: "All" }));
  await user.click(screen.getByRole("button", { name: "Save changes" }));
  expect(await screen.findByText("Product saved")).toBeTruthy();
  expect(sent).toHaveLength(1);
});

test("photos added while others still upload are all kept", async () => {
  const finish = holdUploads();
  const { user } = openProduct();
  const input = await screen.findByLabelText("Add photos");
  await user.upload(input, png("a.png"));
  await user.upload(input, png("b.png"));
  await waitFor(() => expect(finish).toHaveLength(2));
  finish.forEach((done, n) => {
    done({ ...picture(n), id: imageId("product", n) });
  });
  expect(await screen.findByRole("button", { name: "Remove photo 2" })).toBeTruthy();
});

test("a pincode added to all products isn't lost by a product opened before", async () => {
  queryClient.setQueryData(adminKeys.product(product.id), product);
  const { user } = openPage("/", [{ path: "/", Component: PincodesPage }], {
    "GET /admin/pincodes": { items: [] },
    "POST /admin/pincodes": { code: "400005", area: "Colaba", isActive: true, pin: null },
  });
  await user.click(await screen.findByRole("button", { name: "Add pincode" }));
  const dialog = within(await screen.findByRole("dialog"));
  await user.type(dialog.getByLabelText("Pincode"), "400005");
  await user.type(dialog.getByLabelText("Area name"), "Colaba");
  await user.click(dialog.getByRole("button", { name: "Add pincode" }));
  expect(await screen.findByText("Pincode 400005 added")).toBeTruthy();
  expect(queryClient.getQueryData(adminKeys.product(product.id))).toBeUndefined();
});
