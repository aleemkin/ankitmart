import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import type { AdminOrder } from "#shared";
import { Notifications } from "@/features/admin/layout/Notifications.tsx";
import { OrderDetailPage } from "@/features/admin/orders/OrderDetailPage.tsx";
import { OrdersPage } from "@/features/admin/orders/OrdersPage.tsx";
import { dueText } from "@/features/admin/orders/order-text.ts";
import { RefundsPage } from "@/features/admin/orders/RefundsPage.tsx";
import { TodayPage } from "@/features/admin/orders/TodayPage.tsx";
import { istToday } from "@/lib/time.ts";
import { adminOrder, openPage, refusal } from "../render.tsx";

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
const button = (name: string) => screen.findByRole("button", { name });

test("a quick second tap doesn't move the order another step", async () => {
  const { user, sent } = openOrder(
    {},
    { [`PATCH ${URL}/status`]: { ...adminOrder, status: "confirmed" } },
  );
  await user.click(await button("Confirm order"));
  const next = (await button("Mark packed")) as HTMLButtonElement;
  await user.click(next);
  expect(await screen.findByText("AM-7K3F9Q: confirmed")).toBeTruthy();
  expect(sent).toHaveLength(1);
  // It works again a moment later.
  await waitFor(() => expect(next.disabled).toBe(false), { timeout: 2000 });
});

test("on Today, a saved step stays locked until the list shows the next one", async () => {
  const confirmed = { ...adminOrder, status: "confirmed" } as const;
  let saved = false;
  let load: (response: Response) => void = () => {};
  const { user, sent } = openPage("/", [{ path: "/", Component: TodayPage }], {
    "GET /admin/deliveries/today": () =>
      saved
        ? new Promise<Response>((resolve) => {
            load = resolve;
          })
        : Response.json({ items: [adminOrder] }),
    "GET /admin/refunds": { items: [] },
    [`PATCH ${URL}/status`]: () => {
      saved = true;
      return Response.json(confirmed);
    },
  });
  await user.click(await button("Confirm order"));
  expect(await screen.findByText("AM-7K3F9Q: confirmed")).toBeTruthy();
  // Longer than the pause after a step: the list is still loading.
  await new Promise((resolve) => setTimeout(resolve, 1200));
  expect(((await button("Confirm order")) as HTMLButtonElement).disabled).toBe(true);

  load(Response.json({ items: [confirmed] }));
  const next = (await button("Mark packed")) as HTMLButtonElement;
  expect(next.disabled).toBe(true);
  await waitFor(() => expect(next.disabled).toBe(false), { timeout: 2000 });
  expect(sent).toHaveLength(1);
});

test("a step whose answer got lost counts as done, and isn't offered again as the next one", async () => {
  let status: AdminOrder["status"] = "placed";
  const { user, sent } = openOrder(
    {},
    {
      [`GET ${URL}`]: () => Response.json({ ...adminOrder, status }),
      [`PATCH ${URL}/status`]: () => {
        status = "confirmed";
        throw new TypeError("Failed to fetch");
      },
    },
  );
  await user.click(await button("Confirm order"));
  expect(await screen.findByText("AM-7K3F9Q: confirmed")).toBeTruthy();
  expect(screen.queryByText(/Can't reach AnkitMart/)).toBeNull();
  expect(((await button("Mark packed")) as HTMLButtonElement).disabled).toBe(true);
  expect(sent).toHaveLength(1);
});

test("a step that can't be confirmed says to look at the order first", async () => {
  let online = true;
  const { user } = openOrder(
    {},
    {
      [`GET ${URL}`]: () => {
        if (!online) throw new TypeError("Failed to fetch");
        return Response.json(adminOrder);
      },
      [`PATCH ${URL}/status`]: () => {
        online = false;
        throw new TypeError("Failed to fetch");
      },
    },
  );
  await user.click(await button("Confirm order"));
  expect(
    await screen.findByText(/look at the order before you tap again/, {}, { timeout: 5000 }),
  ).toBeTruthy();
}, 10_000);

test("the refund of a deleted customer doesn't say to call them", async () => {
  const { user } = openPage("/", [{ path: "/", Component: RefundsPage }], {
    "GET /admin/refunds": {
      items: [
        {
          ...adminOrder,
          status: "cancelled",
          customer: { name: "Deleted customer", phone: "", isBlocked: false },
          payment: { ...upi("verified"), refund: { status: "pending" } },
        },
      ],
    },
  });
  expect(await screen.findByText(/send the money back to whoever paid/)).toBeTruthy();
  expect(document.querySelector("a[href^='tel:']")).toBeNull();
  await user.click(await button("Mark refund sent"));
  expect(await screen.findByRole("dialog")).toBeTruthy();
  expect(screen.queryByText(/The customer sees this note/)).toBeNull();
});

test("a refused step shows the order as it is now", async () => {
  let status: AdminOrder["status"] = "placed";
  const { user } = openOrder(
    {},
    {
      [`GET ${URL}`]: () => Response.json({ ...adminOrder, status }),
      [`PATCH ${URL}/status`]: () => {
        status = "cancelled";
        return refusal(409, "INVALID_STATE", "This order was cancelled.");
      },
    },
  );
  await user.click(await button("Confirm order"));
  expect(await screen.findByText("This order was cancelled.")).toBeTruthy();
  await waitFor(() => expect(screen.queryByRole("button", { name: "Confirm order" })).toBeNull());
});

test("money received is asked about first, and can't be backed out of while it's saved", async () => {
  let answer = () => {};
  const saved = new Promise<void>((resolve) => {
    answer = resolve;
  });
  const { user, sent } = openOrder({ payment: upi("submitted") });
  const fakeFetch = globalThis.fetch;
  vi.stubGlobal("fetch", async (input: Request) => {
    if (input.method === "GET") return fakeFetch(input);
    sent.push({ request: `${input.method} ${input.url}`, body: "" });
    await saved;
    return Response.json({ ...adminOrder, payment: upi("verified") });
  });

  await user.click(await button("Money received"));
  const dialog = await screen.findByRole("alertdialog");
  expect(dialog.textContent).toContain("Did ₹302 reach you?");
  expect(sent).toEqual([]);

  await user.click(within(dialog).getByRole("button", { name: "Yes, money received" }));
  const back = within(dialog).getByRole("button", { name: "Go back" }) as HTMLButtonElement;
  expect(back.disabled).toBe(true);
  await user.keyboard("{Escape}");
  expect(screen.getByRole("alertdialog")).toBeTruthy();

  answer();
  expect(await screen.findByText("Payment marked as received")).toBeTruthy();
  expect(sent).toHaveLength(1);
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
});

test("says so when the customer sent a UTR while the money was collected at the door", async () => {
  const { user } = openOrder(
    { status: "out_for_delivery" },
    {
      [`POST ${URL}/deliver`]: {
        ...adminOrder,
        status: "delivered",
        payment: { ...upi("collected"), collectedVia: "cash" },
      },
    },
  );
  await user.click(await button("Mark delivered"));
  await user.click(await button("Cash"));
  expect(await screen.findByText(/The customer had also sent UTR 412345678901/)).toBeTruthy();
});

test("a refund for an unchecked payment says to check it first", async () => {
  const { user } = openOrder({
    status: "cancelled",
    payment: { ...upi("submitted"), refund: { status: "pending" } },
  });
  expect(await screen.findByText(/Check the payment above first/)).toBeTruthy();
  await user.click(await button("Mark refund sent"));
  const dialog = await screen.findByRole("dialog");
  expect(dialog.textContent).toContain("You haven't checked that this payment reached you.");
});

test("Today says that refunds are waiting", async () => {
  openPage("/", [{ path: "/", Component: TodayPage }], {
    "GET /admin/deliveries/today": { items: [] },
    "GET /admin/refunds": { items: [adminOrder] },
  });
  const link = await screen.findByRole("link", { name: "1 refund to send" });
  expect(link.getAttribute("href")).toBe("/admin/refunds");
});

test("notices that couldn't be loaded don't look like no notices", async () => {
  const { user } = openPage("/", [{ path: "/", Component: Notifications }], {
    "GET /admin/notifications": () => refusal(403, "FORBIDDEN", "The notices didn't load"),
  });
  await user.click(await button("Notices"));
  expect(await screen.findByText("The notices didn't load")).toBeTruthy();
  expect(screen.queryByText("No new notices.")).toBeNull();
});

describe("when an Express order is due", () => {
  afterEach(() => vi.useRealTimers());

  test("the day it was placed in India, and overdue after that", () => {
    vi.useFakeTimers({ now: new Date("2026-12-23T06:00:00Z") });
    const due = (createdAt: string, status: AdminOrder["status"] = "placed") =>
      dueText({ ...adminOrder, delivery: { type: "express" }, createdAt, status });
    // Already the 23rd in India.
    expect(due("2026-12-22T20:00:00Z")).toBe("Express, today");
    expect(due("2026-12-21T10:00:00Z")).toBe("Overdue: Express, Mon, 21 Dec");
    expect(due("2026-12-21T10:00:00Z", "delivered")).toBe("Express, Mon, 21 Dec");
  });
});

test("orders can be searched, and the text is sent without stray spaces", async () => {
  const asked: (string | null)[] = [];
  const real = Response.json({ items: [], page: 1, total: 0, hasMore: false });
  const { user } = openPage(
    "/admin/orders?status=placed",
    [{ path: "/admin/orders", Component: OrdersPage }],
    { "GET /admin/orders": () => real.clone() },
  );
  expect(await screen.findByText("No orders for today")).toBeTruthy();
  await user.type(screen.getByRole("searchbox", { name: "Search orders" }), "7k3f ");
  expect(await screen.findByText("No orders match")).toBeTruthy();
  expect(screen.getByText("Tap All to search every status.")).toBeTruthy();
  for (const [input] of vi.mocked(fetch).mock.calls) {
    asked.push(new globalThis.URL((input as Request).url).searchParams.get("q"));
  }
  expect(asked[0]).toBeNull();
  expect(asked.at(-1)).toBe("7k3f");
});

test("orders start on today, and a search looks through all days", async () => {
  const { user } = openPage("/admin/orders", [{ path: "/admin/orders", Component: OrdersPage }], {
    "GET /admin/orders": () => Response.json({ items: [], page: 1, total: 0, hasMore: false }),
  });
  const dates = () =>
    vi
      .mocked(fetch)
      .mock.calls.map(([input]) =>
        new globalThis.URL((input as Request).url).searchParams.get("date"),
      );
  const box = (await screen.findByLabelText("Delivery date")) as HTMLInputElement;
  expect(box.value).toBe(istToday());
  await waitFor(() => expect(dates().at(-1)).toBe(istToday()));
  await user.click(await button("All days"));
  await waitFor(() => expect(dates().at(-1)).toBeNull());
  await user.click(await button("Only today"));
  await user.type(screen.getByRole("searchbox", { name: "Search orders" }), "asha");
  expect(await screen.findByText("Delivery date")).toBeTruthy(); // today was picked
  await user.click(await button("All days"));
  await waitFor(() => expect(dates().at(-1)).toBeNull());
});

test("a search without a picked day isn't limited to today", async () => {
  openPage("/admin/orders?q=asha", [{ path: "/admin/orders", Component: OrdersPage }], {
    "GET /admin/orders": () => Response.json({ items: [], page: 1, total: 0, hasMore: false }),
  });
  expect(await screen.findByText("Orders for all days")).toBeTruthy();
});

test("the Orders link on an order goes back to the same search", async () => {
  const { user } = openPage(
    "/admin/orders?status=placed&q=asha",
    [
      { path: "/admin/orders", Component: OrdersPage },
      { path: "/admin/orders/:id", Component: OrderDetailPage },
    ],
    {
      "GET /admin/orders": { items: [adminOrder], page: 1, total: 1, hasMore: false },
      [`GET ${URL}`]: adminOrder,
    },
  );
  await user.click(await screen.findByRole("link", { name: /AM-7K3F9Q/ }));
  await user.click(await screen.findByRole("link", { name: "Orders" }));
  const box = await screen.findByRole("searchbox", { name: "Search orders" });
  expect((box as HTMLInputElement).value).toBe("asha");
  expect(screen.getByRole("button", { name: "Placed" }).getAttribute("aria-pressed")).toBe("true");
});

test("delivered orders are listed by the day they were delivered", async () => {
  openPage("/admin/orders?status=delivered", [{ path: "/admin/orders", Component: OrdersPage }], {
    "GET /admin/orders": () => Response.json({ items: [], page: 1, total: 0, hasMore: false }),
  });
  expect(await screen.findByLabelText("Delivered on")).toBeTruthy();
  expect(await screen.findByText("No orders delivered today")).toBeTruthy();
  const [request] = vi.mocked(fetch).mock.calls.map(([input]) => input as Request);
  const asked = new globalThis.URL(request?.url ?? "");
  expect(asked.searchParams.get("deliveredOn")).toBe(istToday());
  expect(asked.searchParams.get("date")).toBeNull();
});
