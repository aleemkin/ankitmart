import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import type { LatLng, Pincode, Slot } from "#shared";
import { BannersPage } from "@/features/admin/banners/BannersPage.tsx";
import { CategoriesPage } from "@/features/admin/categories/CategoriesPage.tsx";
import { PincodesPage } from "@/features/admin/pincodes/PincodesPage.tsx";
import { SlotsPage } from "@/features/admin/slots/SlotsPage.tsx";
import { openPage, settings } from "../render.tsx";

/** Where the map is moved to. */
let target: LatLng;
vi.mock("@/components/address-map.tsx", () => ({
  default: ({ onChange }: { onChange: (pin: LatLng) => void }) => (
    <button type="button" onClick={() => onChange(target)}>
      Move the map
    </button>
  ),
}));
afterEach(() => vi.restoreAllMocks());

const id = (n: number) => `6b2a29014ea82c0bfb3e31b${n}`;
const slot: Slot = { id: id(1), label: "5–7 PM", startTime: "05:00", isActive: true };
const category = { id: id(2), name: "Snacks", slug: "snacks", image: null, sortOrder: 0 };
const banner = { id: id(3), image: { id: "x", url: "x" }, sortOrder: 0, isActive: true };
const fort: Pincode = {
  code: "400001",
  area: "Fort",
  isActive: true,
  pin: { lat: 18.9388, lng: 72.8354 },
};
const lists = {
  "GET /admin/settings": settings,
  "GET /admin/slots": { items: [slot] },
  "GET /admin/categories": { items: [{ ...category, isActive: true }] },
  "GET /admin/banners": { items: [banner] },
  "GET /admin/pincodes": { items: [fort] },
};
const open = (Component: () => React.ReactNode, api: Record<string, unknown> = {}) =>
  openPage("/", [{ path: "/", Component }], { ...lists, ...api });
const answer = (yes: boolean) => vi.spyOn(window, "confirm").mockReturnValue(yes);
const dialog = async () => within(await screen.findByRole("dialog"));

test.each([
  ["category", CategoriesPage, "Add category", "Name"],
  ["slot", SlotsPage, "Add slot", "Label"],
  ["pincode", PincodesPage, "Add pincode", "Area name"],
  ["area's name", PincodesPage, "Rename", "Area name"],
])("closing a changed %s asks first", async (_, Page, button, field) => {
  const confirm = answer(false);
  const { user } = open(Page);
  await user.click(await screen.findByRole("button", { name: button }));
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(confirm).not.toHaveBeenCalled();

  await user.click(screen.getByRole("button", { name: button }));
  await user.type((await dialog()).getByLabelText(field), "New");
  await user.keyboard("{Escape}");
  expect(confirm).toHaveBeenCalledWith("Leave without saving? Your changes will be lost.");
  expect(screen.getByRole("dialog")).toBeTruthy();
});

test("closing a changed banner asks first", async () => {
  const confirm = answer(false);
  const { user } = open(BannersPage);
  await user.click(await screen.findByRole("button", { name: /Position 1/ }));
  await user.click((await dialog()).getByRole("switch"));
  await user.click(screen.getByRole("button", { name: "Close" }));
  expect(confirm).toHaveBeenCalledTimes(1);
  expect(screen.getByRole("dialog")).toBeTruthy();
});

test("a field's message goes as soon as the field is changed", async () => {
  const { user } = open(SlotsPage);
  await user.click(await screen.findByRole("button", { name: "Add slot" }));
  const form = await dialog();
  await user.click(form.getByRole("button", { name: "Save" }));
  const noLabel = "Enter a label, such as 5–7 PM";
  expect(await form.findByText(noLabel)).toBeTruthy();
  await user.type(form.getByLabelText("Label"), "7");
  expect(form.queryByText(noLabel)).toBeNull();
  expect(form.getByText("Choose a start time")).toBeTruthy();
  fireEvent.change(form.getByLabelText("Starts at"), { target: { value: "19:00" } });
  expect(form.queryByText("Choose a start time")).toBeNull();
  expect(form.getByText("Starts at 7:00 PM")).toBeTruthy();
});

test("a slot shows its start the way people say it, and what an edit doesn't change", async () => {
  const { user } = open(SlotsPage);
  await user.click(await screen.findByRole("button", { name: /5–7 PM\s*Starts at 5:00 AM/ }));
  const form = await dialog();
  expect(form.getByText(/Orders already placed keep the old time/)).toBeTruthy();
  await user.click(form.getByRole("button", { name: "Close" }));
  await user.click(screen.getByRole("button", { name: "Add slot" }));
  expect((await dialog()).queryByText(/Orders already placed/)).toBeNull();
});

test("midday and midnight aren't mixed up", async () => {
  const at = (n: number, startTime: string) => ({ ...slot, id: id(n), startTime });
  open(SlotsPage, { "GET /admin/slots": { items: [at(1, "00:30"), at(2, "12:00")] } });
  expect(await screen.findByText("Starts at 12:30 AM")).toBeTruthy();
  expect(screen.getByText("Starts at 12:00 PM")).toBeTruthy();
});

test("switching a slot off keeps a change made on another device", async () => {
  let now = slot;
  const { user, sent } = open(SlotsPage, {
    "GET /admin/slots": () => Response.json({ items: [now] }),
    [`PUT /admin/slots/${slot.id}`]: (body: string) =>
      Response.json({ id: slot.id, ...JSON.parse(body) }),
  });
  const offer = await screen.findByRole("switch", { name: "Offer 5–7 PM" });
  now = { ...slot, label: "6–8 PM", startTime: "18:00" };
  await user.click(offer);
  expect(await screen.findByText(/6–8 PM is off for new orders/)).toBeTruthy();
  expect(JSON.parse(sent[0]?.body ?? "")).toEqual({
    label: "6–8 PM",
    startTime: "18:00",
    isActive: false,
  });
});

test("an area switched off says that only its pincode is refused", async () => {
  const { user } = open(PincodesPage, { "PATCH /admin/pincodes/400001": fort });
  await user.click(await screen.findByRole("switch", { name: "Deliver to 400001" }));
  expect(await screen.findByText(/^No new orders with pincode 400001\./)).toBeTruthy();
});

const colaba: Pincode = { ...fort, code: "400005", area: "Colaba" };
const near = { lat: 18.94, lng: 72.83 };
const far = { lat: 19.2, lng: 72.97 };
test.each<[string, Pincode, Pincode[], LatLng, string | undefined]>([
  ["far from every other area", { ...colaba, pin: null }, [fort], far, "from your other areas"],
  ["far from where it was", colaba, [], far, "from where Colaba was pinned"],
  ["near another area", { ...colaba, pin: null }, [fort], near, undefined],
  ["the first pin", { ...colaba, pin: null }, [], far, undefined],
])("saving a pin asks when it looks like a slip: %s", async (_, area, others, to, question) => {
  const confirm = answer(false);
  target = to;
  const { user, sent } = open(PincodesPage, {
    "GET /admin/pincodes": { items: [...others, area] },
    "PATCH /admin/pincodes/400005": area,
  });
  await screen.findByText("Colaba");
  const buttons = screen.getAllByRole("button", { name: /Pin on map|Move pin/ });
  await user.click(buttons.at(-1) as HTMLElement);
  await user.click(await screen.findByRole("button", { name: "Move the map" }));
  await user.click(screen.getByRole("button", { name: "Save pin" }));
  if (question) {
    expect(confirm).toHaveBeenCalledWith(expect.stringMatching(/ \d\d km .* Save it anyway\?$/));
    expect(confirm.mock.calls[0]?.[0]).toContain(question);
    expect(sent).toEqual([]);
    confirm.mockReturnValue(true);
    await user.click(screen.getByRole("button", { name: "Save pin" }));
  }
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(confirm).toHaveBeenCalledTimes(question ? 2 : 0);
});
