import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import type { AdminProduct, Banner, LatLng, UploadResult } from "#shared";
import { BannersPage } from "@/features/admin/banners/BannersPage.tsx";
import { PincodesPage } from "@/features/admin/pincodes/PincodesPage.tsx";
import { ProductFormPage } from "@/features/admin/products/ProductFormPage.tsx";
import { adminKeys } from "@/features/admin/queries.ts";
import { SlotsPage } from "@/features/admin/slots/SlotsPage.tsx";
import { adminApi } from "@/lib/api.ts";
import { queryClient } from "@/lib/query.ts";
import { istToday } from "@/lib/time.ts";
import { openPage, settings } from "../render.tsx";

// The real map needs a browser. Its button stands for moving the map.
vi.mock("@/components/address-map.tsx", () => ({
  default: ({ onChange }: { onChange: (pin: LatLng) => void }) => (
    <button type="button" onClick={() => onChange({ lat: 18.9, lng: 72.8 })}>
      Move the map
    </button>
  ),
}));

// jsdom can't read pictures. A file named "3000x2000.png" stands for one of that size.
vi.mock("@/features/admin/form/picture.ts", () => ({
  openPicture: async (file: File) => {
    const [width, height] = file.name.split(/[x.]/).map(Number);
    if (!width || !height) throw new Error("Not a picture");
    return { file, url: "blob:picture", image: new Image(), width, height };
  },
  closePicture: () => {},
  cropPicture: async (_: unknown, area: object) =>
    new File([JSON.stringify(area)], "cropped", { type: "image/webp" }),
}));
// The real one measures the page. Its button stands for dragging the picture.
vi.mock("react-easy-crop", () => ({
  default: ({
    maxZoom,
    onCropAreaChange,
  }: {
    maxZoom: number;
    onCropAreaChange: (percent: object, pixels: object) => void;
  }) => (
    <button
      type="button"
      onClick={() => onCropAreaChange({}, { x: 0, y: 250, width: 3000, height: 1500 })}
    >
      Drag, up to {maxZoom.toFixed(2)}×
    </button>
  ),
}));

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
const readText = (file: File) =>
  new Promise((done) => {
    const reader = new FileReader();
    reader.onload = () => done(reader.result);
    reader.readAsText(file);
  });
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
  revision: 0,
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
  // It starts today, and has no end until one is asked for: then a week later.
  const from = dialog.getByLabelText<HTMLInputElement>(/Show from/);
  expect(from.value).toBe(istToday());
  await user.click(dialog.getByRole("button", { name: /Show until/ }));
  const until = dialog.getByLabelText<HTMLInputElement>(/Show until/);
  expect(Date.parse(until.value) - Date.parse(from.value)).toBe(7 * 86_400_000);
  fireEvent.change(until, { target: { value: "2020-01-01" } });
  await user.click(dialog.getByRole("button", { name: "Save" }));
  expect(await dialog.findByText("Choose a picture")).toBeTruthy();
  expect(sent).toEqual([]);
});

test("a form can't be saved with the old picture while the new one uploads", async () => {
  const finish = holdUploads();
  const { user } = openBanners();
  await user.click(await screen.findByRole("button", { name: /Position 1/ }));
  const dialog = within(await screen.findByRole("dialog"));
  await user.upload(dialog.getByLabelText("Picture"), png("1656x828.png"));
  const save = await dialog.findByRole<HTMLButtonElement>("button", { name: "Uploading…" });
  expect(save.disabled).toBe(true);
  finish[0]?.(picture(9));
  expect(await dialog.findByRole("button", { name: "Save" })).toBeTruthy();
});

test("a picture too small for a banner is refused, and a bigger one is cropped", async () => {
  const finish = holdUploads();
  const { user, sent } = openBanners({ "POST /admin/banners": banners[0] });
  await user.click(await screen.findByRole("button", { name: "Add banner" }));
  const dialog = within(await screen.findByRole("dialog"));
  const choose = (name: string) => user.upload(dialog.getByLabelText("Picture"), png(name));

  await choose("1655x2000.png");
  expect(
    await dialog.findByText("This picture is 1655 × 2000 pixels. It needs at least 1656 × 828."),
  ).toBeTruthy();
  await choose("notes.png");
  expect(await dialog.findByText(/couldn't be read/)).toBeTruthy();
  expect(adminApi.upload).not.toHaveBeenCalled();

  // Closing the crop keeps things as they were.
  await choose("3000x2000.png");
  await user.click(await screen.findByRole("button", { name: "Cancel" }));
  expect(screen.queryByText("Crop picture")).toBeNull();
  expect(adminApi.upload).not.toHaveBeenCalled();

  await choose("3000x2000.png");
  // Zoomed in further, less than 1656 pixels would be left.
  await user.click(await screen.findByRole("button", { name: "Drag, up to 1.81×" }));
  await user.click(screen.getByRole("button", { name: "Use picture" }));
  await waitFor(() => expect(finish).toHaveLength(1));
  const sentFile = vi.mocked(adminApi.upload).mock.calls[0]?.[1].get("file");
  expect(sentFile instanceof File && (await readText(sentFile))).toContain('"y":250');
  finish[0]?.(picture(9));
  await user.click(await dialog.findByRole("button", { name: "Save" }));
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(JSON.parse(sent[0]?.body ?? "")).toMatchObject({ imageId: imageId("banner", 9) });
});

test("with 8 banners on, another one can only be saved switched off", async () => {
  const many = Array.from({ length: 10 }, (_, n) => ({
    id: `6b2a29014ea82c0bfb3e310${n}`,
    image: picture(1),
    sortOrder: n,
    isActive: n > 0, // the first is off
    ...(n === 1 && { endsAt: "2026-01-01T18:29:59.000Z" }), // and the second has ended
  }));
  const { user } = openBanners({
    "GET /admin/banners": { items: many },
    [`PUT /admin/banners/${many[1]?.id}`]: () =>
      Response.json(
        {
          error: {
            code: "VALIDATION_FAILED",
            message: "No place",
            issues: [{ path: "isActive", message: "No place" }],
          },
        },
        { status: 400 },
      ),
  });
  expect(await screen.findByText(/8 of 8 places are taken/)).toBeTruthy();
  const open = async (name: string | RegExp) => {
    await user.click(screen.getByRole("button", { name }));
    const dialog = within(await screen.findByRole("dialog"));
    return { dialog, on: dialog.getByRole<HTMLButtonElement>("switch") };
  };

  const added = await open("Add banner");
  expect(added.on.getAttribute("aria-checked")).toBe("false");
  expect(added.on.disabled).toBe(true);
  expect(added.dialog.getByText(/All 8 places are taken/)).toBeTruthy();
  await user.click(added.dialog.getByRole("button", { name: "Close" }));

  // One that is on can be switched off, and back on again.
  const third = await open(/^Position 3\D/);
  expect(third.dialog.queryByText(/already on/)).toBeNull();
  await user.click(third.on);
  expect(third.on.disabled).toBe(false);
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
  await user.click(third.dialog.getByRole("button", { name: "Close" }));
  expect(confirm).toHaveBeenCalledTimes(1);

  // The API has the last word, next to the switch.
  const ended = await open(/^Position 2\s*Ended/);
  await user.click(ended.dialog.getByRole("button", { name: "Save" }));
  expect(await ended.dialog.findByText("No place")).toBeTruthy();
});

test("a banner's days are whole days in India, and the last one can't have passed", async () => {
  const saved: Banner = {
    ...(banners[0] as Banner),
    startsAt: "2026-01-01T18:30:00.000Z",
    endsAt: "2026-01-03T18:29:59.000Z",
  };
  const { user, sent } = openBanners({
    "GET /admin/banners": { items: [saved] },
    [`PUT /admin/banners/${saved.id}`]: saved,
  });
  await user.click(await screen.findByRole("button", { name: /Position 1\s*Ended/ }));
  const dialog = within(await screen.findByRole("dialog"));
  const from = dialog.getByLabelText<HTMLInputElement>(/Show from/);
  const until = dialog.getByLabelText<HTMLInputElement>(/Show until/);
  expect([from.value, until.value]).toEqual(["2026-01-02", "2026-01-03"]);
  // A year with more digits would break the page.
  expect([from.max, until.max]).toEqual(["2099-12-31", "2099-12-31"]);
  expect(until.min).toBe(istToday());

  fireEvent.change(until, { target: { value: "2026-01-04" } });
  await user.click(dialog.getByRole("button", { name: "Save" }));
  expect(await dialog.findByText("This day has already passed")).toBeTruthy();

  const today = istToday();
  fireEvent.change(from, { target: { value: today } });
  fireEvent.change(until, { target: { value: today } });
  await user.click(dialog.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(JSON.parse(sent[0]?.body ?? "")).toMatchObject({
    startsAt: new Date(`${today}T00:00:00+05:30`).toISOString(),
    endsAt: new Date(`${today}T23:59:59+05:30`).toISOString(),
  });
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

test("an area isn't pinned until the map is moved", async () => {
  const fort = { code: "400001", area: "Fort", isActive: true, pin: null };
  const { user, sent } = openPage("/", [{ path: "/", Component: PincodesPage }], {
    "GET /admin/pincodes": { items: [fort] },
    "PATCH /admin/pincodes/400001": fort,
  });
  await user.click(await screen.findByRole("button", { name: "Pin on map" }));
  const save = await screen.findByRole<HTMLButtonElement>("button", { name: "Save pin" });
  expect(save.disabled).toBe(true);
  await user.click(await screen.findByRole("button", { name: "Move the map" }));
  await user.click(save);
  expect(await screen.findByText("Fort pinned on the map")).toBeTruthy();
  expect(sent[0]?.body).toBe(JSON.stringify({ pin: { lat: 18.9, lng: 72.8 } }));
});

test("photos beyond the eighth aren't uploaded, and the admin is told", async () => {
  const finish = holdUploads();
  const images = [1, 2, 3, 4, 5, 6, 7].map((n) => ({
    id: imageId("product", n),
    sm: picture(n).url,
    lg: picture(n).url,
  }));
  const { user } = openProduct({ [`GET /admin/products/${product.id}`]: { ...product, images } });
  await user.upload(await screen.findByLabelText("Add photos"), [png("a.png"), png("b.png")]);
  expect(
    await screen.findByText("A product can have 8 photos. The rest weren't added."),
  ).toBeTruthy();
  expect(screen.getByText("Uploading 1…")).toBeTruthy();
  expect(finish).toHaveLength(1);
});

test("the slots page says when customers can't order, or only with Express", async () => {
  const slot = { id: id(8), label: "5–7 PM", startTime: "17:00", isActive: true };
  let active = true;
  const { user } = openPage("/", [{ path: "/", Component: SlotsPage }], {
    "GET /admin/settings": { ...settings, expressEnabled: false },
    "GET /admin/slots": () => Response.json({ items: [{ ...slot, isActive: active }] }),
    [`PUT /admin/slots/${slot.id}`]: (body: string) => {
      active = JSON.parse(body).isActive;
      return Response.json({ ...slot, isActive: active });
    },
  });
  const warning = "Customers can't order right now: no delivery slot is on, and Express is off.";
  const offer = await screen.findByRole("switch", { name: "Offer 5–7 PM" });
  expect(screen.queryByText(warning)).toBeNull();
  await user.click(offer);
  expect(await screen.findByText(warning)).toBeTruthy();
  expect(await screen.findByText(/5–7 PM is off for new orders/)).toBeTruthy();
});
