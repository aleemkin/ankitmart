import { screen, waitFor, within } from "@testing-library/react";
import { expect, test } from "vitest";
import type { AdminOrder } from "#shared";
import { AdminLayout } from "@/features/admin/layout/AdminLayout.tsx";
import { OrderDetailPage } from "@/features/admin/orders/OrderDetailPage.tsx";
import { SettingsPage } from "@/features/admin/settings/SettingsPage.tsx";
import { SlotsPage } from "@/features/admin/slots/SlotsPage.tsx";
import { adminOrder, openPage, refusal, settings } from "../render.tsx";

const failed = (message: string) => () => refusal(500, "INTERNAL", message);
const URL = `/admin/orders/${adminOrder.id}`;
const openOrder = (changes: Partial<AdminOrder>, api: Record<string, unknown> = {}) =>
  openPage(URL, [{ path: "/admin/orders/:id", Component: OrderDetailPage }], {
    [`GET ${URL}`]: { ...adminOrder, ...changes },
    ...api,
  });
const upi = (status: AdminOrder["payment"]["status"]): AdminOrder["payment"] => ({
  method: "upi",
  status,
  utr: "412345678901",
});

test("a switch that couldn't be saved says so and goes back", async () => {
  const { user } = openPage("/", [{ path: "/", Component: SettingsPage }], {
    "GET /admin/settings": settings,
    "PATCH /admin/settings": failed("The shop switch wasn't saved"),
  });
  const shop = await screen.findByRole("switch", { name: /The shop is open/ });
  await user.click(shop);
  expect(await screen.findByText("The shop switch wasn't saved")).toBeTruthy();
  expect(shop.getAttribute("aria-checked")).toBe("true");
});

test("the app's theme is saved as soon as it's chosen, and goes back if it couldn't be", async () => {
  let ok = true;
  const { user, sent } = openPage("/", [{ path: "/", Component: SettingsPage }], {
    "GET /admin/settings": settings,
    "PATCH /admin/settings": (body: string) =>
      ok
        ? Response.json({ ...settings, ...JSON.parse(body) })
        : refusal(500, "INTERNAL", "The theme wasn't saved"),
  });
  const classic = await screen.findByRole("radio", { name: "Classic" });
  expect(classic.getAttribute("aria-checked")).toBe("true");
  const diwali = screen.getByRole("radio", { name: "Diwali" });
  await user.click(diwali);
  expect(await screen.findByText("App theme saved")).toBeTruthy();
  expect(JSON.parse(sent[0]?.body ?? "")).toEqual({ appTheme: "diwali" });
  await waitFor(() => expect(diwali.getAttribute("aria-checked")).toBe("true"));

  ok = false;
  await user.click(screen.getByRole("radio", { name: "Holi" }));
  expect(await screen.findByText("The theme wasn't saved")).toBeTruthy();
  await waitFor(() => expect(diwali.getAttribute("aria-checked")).toBe("true"));
});

test("a delivery slot switch that couldn't be saved says so", async () => {
  const id = "6b2a29014ea82c0bfb3e31b5";
  const { user } = openPage("/", [{ path: "/", Component: SlotsPage }], {
    "GET /admin/slots": {
      items: [{ id, label: "5–7 PM", startTime: "17:00", isActive: true }],
    },
    [`PUT /admin/slots/${id}`]: failed("The slot wasn't saved"),
  });
  await user.click(await screen.findByRole("switch", { name: "Offer 5–7 PM" }));
  expect(await screen.findByText("The slot wasn't saved")).toBeTruthy();
});

test("settings are typed in rupees and saved in paise, and only what changed is sent", async () => {
  const { user, sent } = openPage("/", [{ path: "/", Component: SettingsPage }], {
    "GET /admin/settings": { ...settings, shopPhone: "" },
    "PATCH /admin/settings": (body: string) => Response.json({ ...settings, ...JSON.parse(body) }),
  });
  const phone = await screen.findByLabelText("Phone number for customers");
  const fee = screen.getByLabelText("Delivery fee (₹)");
  await user.clear(fee);
  await user.type(fee, "25.5");
  await user.type(phone, "98123");
  await user.click(screen.getByRole("button", { name: "Save settings" }));
  expect(await screen.findByText("Enter a valid Indian mobile number")).toBeTruthy();
  expect(sent).toEqual([]);

  await user.type(phone, "45678");
  await user.click(screen.getByRole("button", { name: "Save settings" }));
  expect(await screen.findByText("Settings saved")).toBeTruthy();
  expect(JSON.parse(sent[0]?.body ?? "")).toEqual({
    shopPhone: "+919812345678",
    deliveryFee: 2550,
  });
});

test("an order with an unchecked UTR can be delivered as it is", async () => {
  const changes = { status: "out_for_delivery", payment: upi("submitted") } as const;
  const { user, sent } = openOrder(changes, {
    [`POST ${URL}/deliver`]: { ...adminOrder, ...changes, status: "delivered" },
  });
  await user.click(await screen.findByRole("button", { name: "Mark delivered" }));
  const dialog = await screen.findByRole("dialog");
  expect(dialog.textContent).toContain("You haven't checked the UPI payment of ₹302 yet");
  await user.click(
    [...dialog.querySelectorAll("button")].find(
      (b) => b.textContent === "Mark delivered",
    ) as Element,
  );
  // Still there to check after the delivery.
  expect(await screen.findByRole("button", { name: "Money received" })).toBeTruthy();
  expect(sent).toEqual([{ request: `POST ${URL}/deliver`, body: "{}" }]);
});

test("money for a delivered order whose payment wasn't found can still be recorded", async () => {
  const changes = { status: "delivered", payment: upi("rejected") } as const;
  const { user, sent } = openOrder(changes, {
    [`POST ${URL}/payment/collect`]: {
      ...adminOrder,
      ...changes,
      payment: { ...upi("collected"), collectedVia: "cash" },
    },
  });
  await user.click(await screen.findByRole("button", { name: "Cash" }));
  expect(await screen.findByText("Paid on delivery (Cash)")).toBeTruthy();
  expect(sent[0]?.body).toBe(JSON.stringify({ collectedVia: "cash" }));
});

test("the phone menu closes on every link, even the page that's already open", async () => {
  const { user } = openPage(
    "/admin/slots",
    [
      {
        path: "/admin",
        Component: AdminLayout,
        children: [
          { path: "slots", element: <h1>Slots</h1> },
          { path: "refunds", element: <h1>Refunds page</h1> },
        ],
      },
    ],
    { "GET /admin/settings": settings, "GET /admin/notifications": { items: [] } },
  );
  for (const [link, page] of [
    ["Delivery slots", "Slots"],
    ["Refunds", "Refunds page"],
  ] as const) {
    await user.click(await screen.findByRole("button", { name: "Menu" }));
    await user.click(within(await screen.findByRole("dialog")).getByRole("link", { name: link }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByRole("heading", { name: page })).toBeTruthy();
  }
});
