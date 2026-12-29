import { screen, within } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import type { AdminOrder } from "#shared";
import { OrderDetailPage } from "@/features/admin/orders/OrderDetailPage.tsx";
import { paymentSummary } from "@/features/admin/orders/order-text.ts";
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
const blocked = { ...adminOrder.customer, isBlocked: true };
const deleted = { id: null, name: "", phone: "", isBlocked: false };
const button = (name: string) => screen.findByRole("button", { name });

describe("a payment that wasn't found", () => {
  test("can be marked as received later, and a cancelled order then has a refund", async () => {
    const { user, sent } = openOrder(
      { status: "cancelled", payment: upi("rejected") },
      {
        [`POST ${URL}/payment/verify`]: {
          ...adminOrder,
          status: "cancelled",
          payment: { ...upi("verified"), refund: { status: "pending" } },
        },
      },
    );
    await user.click(await button("I found the payment"));
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog.textContent).toContain("Did ₹302 reach you after all?");
    expect(dialog.textContent).toContain("The order then appears under Refunds");
    await user.click(within(dialog).getByRole("button", { name: "Yes, money received" }));
    expect(await button("Mark refund sent")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "I found the payment" })).toBeNull();
    expect(sent.map((s) => s.request)).toEqual([`POST ${URL}/payment/verify`]);
  });

  test("says nothing about refunds while the order goes on", async () => {
    const { user } = openOrder({ payment: upi("rejected") });
    expect(await screen.findByText("Collect ₹302 when you deliver.")).toBeTruthy();
    await user.click(await button("I found the payment"));
    expect((await screen.findByRole("alertdialog")).textContent).not.toContain("Refunds");
  });

  test("of a deleted account doesn't ask for money from nobody", async () => {
    const order = { status: "delivered", payment: upi("rejected"), customer: deleted } as const;
    openOrder(order);
    expect(await screen.findByText(/you can't reach them any more/)).toBeTruthy();
    expect(paymentSummary({ ...adminOrder, ...order })).toBe("UPI not found (₹302)");
    expect(paymentSummary({ ...adminOrder, ...order, customer: adminOrder.customer })).toBe(
      "UPI not found. Collect ₹302",
    );
  });
});

test("the dialogs don't promise that the customer gets a message", async () => {
  const { user } = openOrder({ payment: upi("submitted") });
  for (const name of ["Money received", "Not received", "Cancel order"]) {
    await user.click(await button(name));
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog.textContent).toContain("but only the app sends them a message");
    expect(dialog.textContent).not.toContain("is told");
    // "Not received" can be put right later, the others can't.
    expect(dialog.textContent?.includes("You can't undo this.")).toBe(name !== "Not received");
    await user.keyboard("{Escape}");
  }
});

test("a blocked customer's order says so, and that no UTR will come", async () => {
  const { user } = openOrder({ customer: blocked });
  expect(await screen.findByText("Blocked")).toBeTruthy();
  expect(screen.getByText(/This customer is blocked, so they can't send a UTR/)).toBeTruthy();
  await user.click(await button("Cancel order"));
  const dialog = await screen.findByRole("alertdialog");
  expect(dialog.textContent).toContain("they can't see their order");
  expect(dialog.textContent).toContain("no refund will be listed");
});

test("cancelling says what happens to the stock, and to a UTR that came meanwhile", async () => {
  const { user, sent } = openOrder(
    {},
    {
      [`PATCH ${URL}/status`]: {
        ...adminOrder,
        status: "cancelled",
        payment: { ...upi("submitted"), refund: { status: "pending" } },
      },
    },
  );
  await user.click(await button("Cancel order"));
  const dialog = await screen.findByRole("alertdialog");
  expect(dialog.textContent).toContain("set its stock to 0 under Products");
  expect(dialog.textContent).toContain("Don't write the customer's name or phone number.");
  await user.type(within(dialog).getByLabelText("Reason, shown to the customer"), "Out of stock ");
  await user.click(within(dialog).getByRole("button", { name: "Cancel order" }));
  expect(
    await screen.findByText("AM-7K3F9Q cancelled. Its UPI payment of ₹302 is under Refunds."),
  ).toBeTruthy();
  expect(JSON.parse(sent[0]?.body ?? "")).toEqual({ status: "cancelled", reason: "Out of stock" });
});

test("the steps that can't be taken back say so", async () => {
  const { user } = openOrder({ status: "out_for_delivery", payment: upi("verified") });
  await user.click(await button("Mark delivered"));
  expect((await screen.findByRole("dialog")).textContent).toContain("You can't undo this.");
});

test.each([400, 404])(
  "a wrong link (%i) leads to the orders instead of trying again",
  async (status) => {
    openOrder({}, { [`GET ${URL}`]: () => refusal(status, "NOT_FOUND", "No") });
    expect(await screen.findByText("Order not found")).toBeTruthy();
    const link = screen.getByRole("link", { name: "Orders" });
    expect(link.getAttribute("href")).toBe("/admin/orders");
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  },
);
