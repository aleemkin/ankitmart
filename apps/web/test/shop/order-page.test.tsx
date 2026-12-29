import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import type { Order } from "#shared";
import { OrderPage } from "@/features/shop/orders/OrderPage.tsx";
import { OrdersPage } from "@/features/shop/orders/OrdersPage.tsx";
import { keys } from "@/features/shop/queries.ts";
import { queryClient } from "@/lib/query.ts";
import { istToday } from "@/lib/time.ts";
import { openPage, order, refusal, settings } from "../render.tsx";

const URL = `/orders/${order.id}`;
const open = (changes: Partial<Order> = {}, api: Record<string, unknown> = {}) =>
  openPage(URL, [{ path: "/orders/:id", Component: OrderPage }], {
    "GET /settings/public": settings,
    [`GET ${URL}`]: { ...order, ...changes },
    ...api,
  });
/** An order after the customer sent a UTR: there's no UPI link any more. */
const paid = (status: Order["payment"]["status"], more: Partial<Order> = {}): Partial<Order> => ({
  payment: { method: "upi", status, utr: "412345678901" },
  upiLink: undefined,
  ...more,
});

/** Types a UTR and sends it, past the question whether it's right. */
async function sendUtr(user: UserEvent, utr = "412345678901") {
  await user.type(await screen.findByLabelText("UTR / UPI reference number"), utr);
  await user.click(screen.getByRole("button", { name: "Send UTR number" }));
  await user.click(await screen.findByRole("button", { name: "Yes, send it" }));
}

test("an unpaid UPI order shows how to pay, and sends a pasted UTR as 12 digits", async () => {
  const { user, sent } = open({}, { [`POST ${URL}/payment`]: { ...order, ...paid("submitted") } });
  expect(await screen.findByRole("heading", { name: /Pay by UPI.*₹302/ })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Open UPI app" }).getAttribute("href")).toBe(
    order.upiLink,
  );

  const utr = screen.getByLabelText("UTR / UPI reference number");
  await user.type(utr, "4123");
  expect(screen.getByText("4 of 12 digits")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Send UTR number" }));
  expect(await screen.findByText(/12-digit number in your UPI app/)).toBeTruthy();
  expect(sent).toEqual([]);

  await user.clear(utr);
  await user.click(utr);
  await user.paste("UTR: 4123 4567 8901");
  await user.keyboard("{Enter}");
  const question = await screen.findByRole("alertdialog", { name: "Is this UTR number right?" });
  expect(question.textContent).toContain("4123 4567 8901");
  await user.click(screen.getByRole("button", { name: "Check again" }));
  expect(sent).toEqual([]);
  await user.click(screen.getByRole("button", { name: "Send UTR number" }));
  await user.click(await screen.findByRole("button", { name: "Yes, send it" }));
  expect(await screen.findByText("We're checking your payment")).toBeTruthy();
  expect(sent).toHaveLength(1);
  expect(sent[0]?.body).toBe(JSON.stringify({ utr: "412345678901" }));
  expect(screen.queryByText(/Pay by UPI/)).toBeNull();
});

test("a number longer than 12 digits is never cut to look like a UTR, or sent", async () => {
  const { user, sent } = open();
  await user.click(await screen.findByLabelText("UTR / UPI reference number"));
  await user.paste("T2412231053123456789012");
  expect(screen.getByText("That's 22 digits. The UTR number has exactly 12.")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Send UTR number" }));
  expect(await screen.findByText(/12-digit number in your UPI app/)).toBeTruthy();
  expect(sent).toEqual([]);
});

test("a UTR the API refuses shows why, next to the field", async () => {
  const { user } = open(
    {},
    {
      [`POST ${URL}/payment`]: () =>
        refusal(409, "CONFLICT", "This UTR was already used for another order"),
    },
  );
  await sendUtr(user);
  expect(await screen.findByText("This UTR was already used for another order")).toBeTruthy();
});

test("a UTR refused because the order was paid at the door says so after the form is gone", async () => {
  let now: Order = order;
  const { user } = open(
    {},
    {
      [`GET ${URL}`]: () => Response.json(now),
      [`POST ${URL}/payment`]: () => {
        now = {
          ...order,
          status: "delivered",
          canCancel: false,
          upiLink: undefined,
          payment: { method: "upi", status: "collected", collectedVia: "cash" },
        };
        return refusal(409, "INVALID_STATE", "This order was already paid when it was delivered");
      },
    },
  );
  await sendUtr(user);
  expect(await screen.findByText("This order was already paid when it was delivered")).toBeTruthy();
  expect(screen.queryByLabelText("UTR / UPI reference number")).toBeNull();
});

test("a payment that wasn't found says so, with one button to call the shop", async () => {
  open(paid("rejected"));
  expect(await screen.findByText(/or pay when your order is delivered/)).toBeTruthy();
  const call = await screen.findAllByRole("link", { name: /Call the shop/ });
  expect(call.map((a) => a.getAttribute("href"))).toEqual(["tel:+919812345678"]);
});

test("a cancelled order whose payment wasn't found says why there's no refund", async () => {
  open(paid("rejected", { status: "cancelled", canCancel: false }));
  expect(await screen.findByText(/There's nothing to refund/)).toBeTruthy();
  expect(await screen.findAllByRole("link", { name: /Call the shop/ })).toHaveLength(1);
});

test("cancelling an unpaid UPI order warns that a payment needs its UTR sent first", async () => {
  const { user } = open();
  await user.click(await screen.findByRole("button", { name: "Cancel order" }));
  expect(await screen.findByText(/Already paid\? Send us the UTR number first/)).toBeTruthy();
});

const cancelled = { status: "cancelled", canCancel: false, upiLink: undefined } as const;

test("a cancelled UPI order still takes the UTR of someone who had paid", async () => {
  const refunding: Order = {
    ...order,
    ...cancelled,
    payment: {
      method: "upi",
      status: "submitted",
      utr: "412345678901",
      refund: { status: "pending" },
    },
  };
  const { user, sent } = open(cancelled, { [`POST ${URL}/payment`]: refunding });
  expect(await screen.findByText(/we'll send your money back once we find it/)).toBeTruthy();
  expect(screen.queryByText(/Pay by UPI/)).toBeNull();
  expect(screen.getByText("Nothing to pay")).toBeTruthy();
  expect(await screen.findAllByRole("link", { name: /Call the shop/ })).toHaveLength(1);
  await sendUtr(user);
  expect(await screen.findByText(/Once we find it, we'll send ₹302 back/)).toBeTruthy();
  expect(sent.map((s) => s.body)).toEqual([JSON.stringify({ utr: "412345678901" })]);
});

test("a typed UTR isn't lost without a word when the order is paid at the door", async () => {
  let now: Order = order;
  const { user, sent } = open({}, { [`GET ${URL}`]: () => Response.json(now) });
  await user.type(await screen.findByLabelText("UTR / UPI reference number"), "412345678901");
  now = {
    ...order,
    status: "delivered",
    canCancel: false,
    upiLink: undefined,
    payment: { method: "upi", status: "collected", collectedVia: "cash" },
  };
  await queryClient.invalidateQueries({ queryKey: keys.orders });
  expect(await screen.findByText(/wasn't sent. If you also paid by UPI/)).toBeTruthy();
  expect(await screen.findAllByRole("link", { name: /Call the shop/ })).toHaveLength(1);
  expect(sent).toEqual([]);
});

test("the UTR can be sent also when the shop has no UPI ID any more, and only once", async () => {
  const { user, sent } = open(
    { upiLink: undefined },
    { [`POST ${URL}/payment`]: { ...order, ...paid("submitted") } },
  );
  expect(await screen.findByText(/we'll check your payment/)).toBeTruthy();
  await user.type(screen.getByLabelText("UTR / UPI reference number"), "412345678901");
  await user.click(screen.getByRole("button", { name: "Send UTR number" }));
  const yes = await screen.findByRole("button", { name: "Yes, send it" });
  act(() => {
    yes.click();
    yes.click();
  });
  expect(await screen.findByText("We're checking your payment")).toBeTruthy();
  expect(sent).toHaveLength(1);
});

test("the cancel question goes once the order is cancelled, also when the answer got lost", async () => {
  let now: Order = order;
  const { user } = open(
    {},
    {
      [`GET ${URL}`]: () => Response.json(now),
      [`POST ${URL}/cancel`]: () => {
        now = {
          ...order,
          ...cancelled,
          statusHistory: [{ status: "cancelled", at: order.createdAt, by: "customer" }],
        };
        throw new TypeError("Failed to fetch");
      },
    },
  );
  await user.click(await screen.findByRole("button", { name: "Cancel order" }));
  const dialog = await screen.findByRole("alertdialog");
  await user.click(within(dialog).getByRole("button", { name: "Cancel order" }));
  expect(await screen.findByText(/You cancelled this order/)).toBeTruthy();
  expect(screen.queryByRole("alertdialog")).toBeNull();
});

test("a UTR being typed stays when the shop cancels the order", async () => {
  const { user } = open();
  await user.type(await screen.findByLabelText("UTR / UPI reference number"), "4123");
  act(() => void queryClient.setQueryData(keys.order(order.id), { ...order, ...cancelled }));
  expect(await screen.findByText("Already paid?")).toBeTruthy();
  const field = screen.getByLabelText<HTMLInputElement>("UTR / UPI reference number");
  expect(field.value).toBe("4123");
});

test("someone who sent a UTR and also paid at the door is told how to get the first one back", async () => {
  open({
    ...paid("collected", { status: "delivered", canCancel: false }),
    payment: { method: "upi", status: "collected", collectedVia: "cash", utr: "412345678901" },
  });
  expect(
    await screen.findByText(/You paid the shop for this order in cash\. You had also sent us/),
  ).toBeTruthy();
  expect(await screen.findAllByRole("link", { name: /Call the shop/ })).toHaveLength(1);
});

test("the UPI ID to type is the one in the QR code", async () => {
  open({}, { "GET /settings/public": { ...settings, upiVpa: "old@okaxis" } });
  expect(await screen.findByText("ankitmart@okaxis")).toBeTruthy();
  expect(screen.queryByText("old@okaxis")).toBeNull();
});

test("an unpaid UPI order warns that it may be cancelled, until it's on its way", async () => {
  open();
  expect(await screen.findByText(/or the shop may cancel the order/)).toBeTruthy();
  cleanup();
  queryClient.clear();
  open({ status: "out_for_delivery", canCancel: false });
  expect(await screen.findByText(/or pay when your order arrives/)).toBeTruthy();
  expect(screen.queryByText(/may cancel/)).toBeNull();
});

test("three hours into today's slot, the order says to call the shop", async () => {
  const slotStarted = (hoursAgo: number): Partial<Order> => {
    const start = new Date(Date.now() - hoursAgo * 60 * 60_000);
    const time = start.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata" }).slice(0, 5);
    return {
      delivery: { type: "slot", slot: { date: istToday(start), label: "Slot", startTime: time } },
    };
  };
  // A fixed afternoon, so that the slot is always on the same day.
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-21T14:00:00+05:30") });
  try {
    open(slotStarted(2.5));
    await screen.findByText("Order AM-7K3F9Q");
    expect(screen.queryByText(/Not here yet/)).toBeNull();
    cleanup();
    queryClient.clear();
    open(slotStarted(3.5));
    expect(await screen.findByText(/Not here yet\? Please call the shop/)).toBeTruthy();
    cleanup();
    queryClient.clear();
    open({ ...slotStarted(3.5), status: "delivered", canCancel: false });
    await screen.findByText("Order AM-7K3F9Q");
    expect(screen.queryByText(/Not here yet/)).toBeNull();
  } finally {
    vi.useRealTimers();
  }
});

test("an order that couldn't be refreshed says it may be out of date, until it works again", async () => {
  let works = true;
  const answer = () => (works ? Response.json(order) : refusal(429, "RATE_LIMITED", "Too fast"));
  open({}, { [`GET ${URL}`]: answer });
  await screen.findByText("Order AM-7K3F9Q");
  expect(screen.queryByText(/may be out of date/)).toBeNull();
  works = false;
  await act(() => queryClient.refetchQueries({ queryKey: keys.order(order.id) }));
  expect(await screen.findByText("Couldn't refresh. This may be out of date.")).toBeTruthy();
  expect(screen.getByText("Order AM-7K3F9Q")).toBeTruthy();
  works = true;
  await act(() => queryClient.refetchQueries({ queryKey: keys.order(order.id) }));
  await waitFor(() => expect(screen.queryByText(/may be out of date/)).toBeNull());
});

test("the list of orders checks again every 30 seconds while something is open", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "setInterval", "clearTimeout", "clearInterval"] });
  try {
    let now: Order = order;
    const list = () =>
      Response.json({ items: [now], page: 1, limit: 20, total: 1, hasMore: false });
    openPage("/orders", [{ path: "/orders", Component: OrdersPage }], { "GET /orders": list });
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(screen.getByText("Placed")).toBeTruthy();
    now = { ...order, ...cancelled };
    await act(() => vi.advanceTimersByTimeAsync(31_000));
    expect(screen.getByText("Cancelled")).toBeTruthy();
    now = order; // nothing is open any more, so it isn't asked again
    await act(() => vi.advanceTimersByTimeAsync(61_000));
    expect(screen.getByText("Cancelled")).toBeTruthy();
  } finally {
    vi.useRealTimers();
  }
});

test("a refund is promised only once the shop has found the payment", async () => {
  const refund = { status: "pending" } as const;
  const cancelled = (status: "submitted" | "verified") =>
    open({
      ...paid(status, { status: "cancelled", canCancel: false }),
      payment: { method: "upi", status, utr: "412345678901", refund },
    });
  cancelled("submitted");
  expect(await screen.findByText(/Once we find it, we'll send ₹302 back/)).toBeTruthy();
  expect(screen.queryByText("We'll send your refund")).toBeNull();
  cleanup();
  queryClient.clear();
  cancelled("verified");
  expect(await screen.findByText("We'll send your refund")).toBeTruthy();
});

test("more orders that couldn't be loaded say so, and the button stays", async () => {
  let page = 0;
  const { user } = openPage("/orders", [{ path: "/orders", Component: OrdersPage }], {
    "GET /orders": () =>
      ++page === 1
        ? Response.json({ items: [order], page: 1, limit: 1, total: 2, hasMore: true })
        : refusal(400, "BAD_REQUEST", "The next page didn't load"),
  });
  await user.click(await screen.findByRole("button", { name: "Show older orders" }));
  expect(await screen.findByText("The next page didn't load")).toBeTruthy();
  expect(screen.getByText(/AM-7K3F9Q/)).toBeTruthy();
  expect(screen.getByRole("button", { name: "Show older orders" })).toBeTruthy();
});

test("the shop's number is left out until the admin sets it", async () => {
  open({}, { "GET /settings/public": { ...settings, shopPhone: "" } });
  await screen.findByText("Order AM-7K3F9Q");
  await waitFor(() => expect(screen.getByText("Bill")).toBeTruthy());
  expect(screen.queryByRole("link", { name: /Call the shop/ })).toBeNull();
});

test("cancelling asks first, and stays open with the reason when it fails", async () => {
  let works = false;
  const { user, sent } = open(
    {},
    {
      [`POST ${URL}/cancel`]: () =>
        works
          ? Response.json({
              ...order,
              status: "cancelled",
              cancelReason: "Ordered twice",
              statusHistory: [
                ...order.statusHistory,
                { status: "cancelled", at: order.createdAt, by: "customer" },
              ],
              canCancel: false,
              upiLink: undefined,
            })
          : refusal(409, "CONFLICT", "This order is already packed"),
    },
  );
  await user.click(await screen.findByRole("button", { name: "Cancel order" }));
  const dialog = await screen.findByRole("alertdialog");
  await user.type(dialog.querySelector("textarea") as HTMLElement, "Ordered twice");
  const confirm = () =>
    user.click(
      [...dialog.querySelectorAll("button")].find(
        (b) => b.textContent === "Cancel order",
      ) as Element,
    );
  await confirm();
  expect(await screen.findByText("This order is already packed")).toBeTruthy();
  expect(screen.getByRole("alertdialog")).toBeTruthy();

  works = true;
  await confirm();
  expect(await screen.findByText("You cancelled this order: Ordered twice")).toBeTruthy();
  expect(screen.queryByRole("alertdialog")).toBeNull();
  expect(sent.at(-1)?.body).toBe(JSON.stringify({ reason: "Ordered twice" }));
});

test("a cancel dialog stays open when the order is packed meanwhile, and says why it's refused", async () => {
  let now: Order = order;
  const { user } = open(
    {},
    {
      [`GET ${URL}`]: () => Response.json(now),
      [`POST ${URL}/cancel`]: () => refusal(409, "INVALID_STATE", "It's already packed"),
    },
  );
  await user.click(await screen.findByRole("button", { name: "Cancel order" }));
  await user.type(await screen.findByLabelText("Reason (optional)"), "Not at home");
  now = { ...order, status: "packed", canCancel: false };
  await act(() => queryClient.refetchQueries({ queryKey: keys.order(order.id) }));
  await screen.findByText(/it can't be cancelled here/);
  expect(screen.getByDisplayValue("Not at home")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Cancel order" }));
  expect(await screen.findByText("It's already packed")).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Keep order" }));
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  expect(screen.queryByRole("button", { name: "Cancel order" })).toBeNull();
});

test("a packed order can't be cancelled, and says why", async () => {
  open({ status: "packed", canCancel: false });
  expect(await screen.findByText(/it can't be cancelled here/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Cancel order" })).toBeNull();
});

test("an incomplete order link shows a way back, not a form error", async () => {
  open(
    {},
    {
      [`GET ${URL}`]: () => refusal(400, "VALIDATION_ERROR", "Please check the highlighted fields"),
    },
  );
  expect(await screen.findByText("Order not found")).toBeTruthy();
});

test("an order that isn't the customer's shows a way back", async () => {
  open({}, { [`GET ${URL}`]: () => refusal(404, "NOT_FOUND", "Order not found") });
  expect(await screen.findByRole("link", { name: "Your orders" })).toBeTruthy();
});
