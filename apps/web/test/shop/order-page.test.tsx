import { cleanup, screen, waitFor } from "@testing-library/react";
import { expect, test } from "vitest";
import type { Order } from "#shared";
import { OrderPage } from "@/features/shop/orders/OrderPage.tsx";
import { OrdersPage } from "@/features/shop/orders/OrdersPage.tsx";
import { queryClient } from "@/lib/query.ts";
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
  await user.click(screen.getByRole("button", { name: "Send UTR number" }));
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
  await user.type(await screen.findByLabelText("UTR / UPI reference number"), "412345678901");
  await user.click(screen.getByRole("button", { name: "Send UTR number" }));
  expect(await screen.findByText("This UTR was already used for another order")).toBeTruthy();
});

test("a UTR refused because the shop cancelled meanwhile shows the order as it is now", async () => {
  let now: Order = order;
  const { user } = open(
    {},
    {
      [`GET ${URL}`]: () => Response.json(now),
      [`POST ${URL}/payment`]: () => {
        now = { ...order, status: "cancelled", canCancel: false, upiLink: undefined };
        return refusal(409, "INVALID_STATE", "This order was cancelled.");
      },
    },
  );
  await user.type(await screen.findByLabelText("UTR / UPI reference number"), "412345678901");
  await user.click(screen.getByRole("button", { name: "Send UTR number" }));
  expect(await screen.findByText(/If you already paid for this order/)).toBeTruthy();
  expect(screen.queryByText(/Pay by UPI/)).toBeNull();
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

test("a cancelled UPI order without a UTR says who to call if it was paid", async () => {
  open({ status: "cancelled", canCancel: false, upiLink: undefined });
  expect(await screen.findByText(/If you already paid for this order/)).toBeTruthy();
  expect(screen.getByText("Nothing to pay")).toBeTruthy();
  expect(await screen.findAllByRole("link", { name: /Call the shop/ })).toHaveLength(1);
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
