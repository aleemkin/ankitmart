import { screen, waitFor } from "@testing-library/react";
import { expect, test } from "vitest";
import type { AdminOrder } from "#shared";
import { OrderDetailPage } from "@/features/admin/orders/OrderDetailPage.tsx";
import { TodayPage } from "@/features/admin/orders/TodayPage.tsx";
import { UnsettledPage } from "@/features/admin/orders/UnsettledPage.tsx";
import { queryClient } from "@/lib/query.ts";
import { istToday } from "@/lib/time.ts";
import { adminOrder, openPage, refusal } from "../render.tsx";

const upi = (status: AdminOrder["payment"]["status"]): AdminOrder["payment"] => ({
  method: "upi",
  status,
  utr: "412345678901",
});
const toCheck: AdminOrder = { ...adminOrder, status: "delivered", payment: upi("submitted") };
const notFound: AdminOrder = {
  ...adminOrder,
  id: "6b2a29014ea82c0bfb3e31bd",
  orderNo: "AM-2B3C4D",
  status: "delivered",
  payment: upi("rejected"),
};
const nothing = {
  "GET /admin/deliveries/today": { items: [], tomorrow: 0 },
  "GET /admin/refunds": { items: [] },
  "GET /admin/payments/unsettled": { items: [] },
};
const openToday = (api: Record<string, unknown>) =>
  openPage(
    "/admin",
    [
      { path: "/admin", Component: TodayPage },
      { path: "/admin/unsettled", Component: UnsettledPage },
      { path: "/admin/orders/:id", Component: OrderDetailPage },
    ],
    { ...nothing, ...api },
  );

test("with nothing else to do, Today only says so", async () => {
  openToday({});
  expect(await screen.findByText("All done for today")).toBeTruthy();
  expect(screen.queryByRole("link")).toBeNull();
});

test("orders for tomorrow are announced, also when today is done", async () => {
  openToday({ "GET /admin/deliveries/today": { items: [], tomorrow: 2 } });
  const link = await screen.findByRole("link", { name: "2 orders for tomorrow" });
  const tomorrow = istToday(new Date(Date.now() + 24 * 60 * 60 * 1000));
  expect(link.getAttribute("href")).toBe(`/admin/orders?date=${tomorrow}`);
  expect(screen.getByText("All done for today")).toBeTruthy();
});

test("a delivered order's unchecked payment stays on Today; one not found is only in the list", async () => {
  const { user } = openToday({
    "GET /admin/payments/unsettled": { items: [toCheck, notFound] },
    [`GET /admin/orders/${toCheck.id}`]: toCheck,
  });
  await user.click(await screen.findByRole("link", { name: "1 UPI payment to check" }));
  expect(await screen.findByRole("heading", { name: "To check" })).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Not paid yet" })).toBeTruthy();
  expect(screen.getByText("UPI not found. Collect ₹302")).toBeTruthy();

  await user.click(screen.getByRole("link", { name: /AM-7K3F9Q/ }));
  expect(await screen.findByRole("button", { name: "Money received" })).toBeTruthy();
  await user.click(screen.getByRole("link", { name: "UPI payments" }));
  expect(await screen.findByRole("heading", { name: "To check" })).toBeTruthy();
});

test("only payments that weren't found: nothing to check on Today", async () => {
  openToday({ "GET /admin/payments/unsettled": { items: [notFound] } });
  expect(await screen.findByText("All done for today")).toBeTruthy();
  await waitFor(() => expect(queryClient.isFetching()).toBe(0));
  expect(screen.queryByText(/UPI payment/)).toBeNull();
});

test("a refresh that failed is said, until the next good one", async () => {
  let ok = true;
  openToday({
    "GET /admin/deliveries/today": () =>
      ok
        ? Response.json({ items: [adminOrder], tomorrow: 0 })
        : refusal(400, "VALIDATION_FAILED", "No"),
  });
  const warning = "Couldn't refresh. This may be out of date.";
  expect(await screen.findByText("AM-7K3F9Q")).toBeTruthy();
  expect(screen.queryByText(warning)).toBeNull();

  ok = false;
  void queryClient.refetchQueries({ queryKey: ["admin", "today"] });
  expect(await screen.findByText(warning)).toBeTruthy();
  expect(screen.getByText("AM-7K3F9Q")).toBeTruthy();

  ok = true;
  void queryClient.refetchQueries({ queryKey: ["admin", "today"] });
  await waitFor(() => expect(screen.queryByText(warning)).toBeNull());
});

test("an order opened from Today leads back to Today", async () => {
  const { user } = openToday({
    "GET /admin/deliveries/today": { items: [adminOrder], tomorrow: 0 },
    [`GET /admin/orders/${adminOrder.id}`]: adminOrder,
  });
  await user.click(await screen.findByRole("link", { name: /AM-7K3F9Q/ }));
  const back = await screen.findByRole("link", { name: "Today" });
  expect(back.getAttribute("href")).toBe("/admin");
  await user.click(back);
  expect(await screen.findByRole("heading", { name: "Today's deliveries" })).toBeTruthy();
});
