import { screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { CustomersPage } from "@/features/admin/customers/CustomersPage.tsx";
import { AdminLayout } from "@/features/admin/layout/AdminLayout.tsx";
import { Notifications } from "@/features/admin/layout/Notifications.tsx";
import { FormDialog } from "@/features/admin/ui.tsx";
import { queryClient } from "@/lib/query.ts";
import { openPage, settings } from "../render.tsx";

afterEach(() => vi.restoreAllMocks());

const slot = (isActive: boolean) => ({
  items: [{ id: "6b2a29014ea82c0bfb3e31b5", label: "5–7 PM", startTime: "17:00", isActive }],
});
const NO_TIMES = /Customers can't order: no delivery slot is on, and Express is off/;

async function bars(path: string, changes: object, slots: object) {
  openPage(
    path,
    [
      {
        path: "/admin",
        Component: AdminLayout,
        children: [
          { index: true, element: <h1>Today</h1> },
          { path: "slots", element: <h1>Slots</h1> },
        ],
      },
    ],
    {
      "GET /admin/settings": { ...settings, ...changes },
      "GET /admin/slots": slots,
      "GET /admin/notifications": { items: [] },
    },
  );
  await screen.findByRole("heading");
  await waitFor(() => expect(queryClient.isFetching()).toBe(0));
  return {
    noTimes: screen.queryByRole("link", { name: NO_TIMES })?.getAttribute("href"),
    closed: Boolean(screen.queryByText(/The shop is closed/)),
  };
}

const noExpress = { expressEnabled: false };
test.each([
  ["no slot is on and Express is off", "/admin", noExpress, slot(false), "/admin/slots", false],
  ["there are no slots at all", "/admin", noExpress, { items: [] }, "/admin/slots", false],
  ["the slots page says it itself", "/admin/slots", noExpress, slot(false), undefined, false],
  ["Express is on", "/admin", {}, slot(false), undefined, false],
  ["a slot is on", "/admin", noExpress, slot(true), undefined, false],
  [
    "the shop is closed",
    "/admin",
    { ...noExpress, storeOpen: false },
    slot(false),
    undefined,
    true,
  ],
])("the bar that nobody can order: %s", async (_, path, changes, slots, noTimes, closed) => {
  expect(await bars(path, changes, slots)).toEqual({ noTimes, closed });
});

test("Remove all removes only the notices that were on screen", async () => {
  const notice = (n: number) => ({
    id: `6b2a29014ea82c0bfb3e31b${n}`,
    type: "new_order",
    orderId: "6b2a29014ea82c0bfb3e31bc",
    orderNo: `AM-00000${n}`,
    message: `New order AM-00000${n}`,
    createdAt: "2026-12-21T10:00:00.000Z",
  });
  let items = [notice(2), notice(1)];
  const { user } = openPage("/", [{ path: "/", Component: Notifications }], {
    "GET /admin/notifications": () => Response.json({ items }),
    "DELETE /admin/notifications": () => {
      items = [notice(3)]; // came in after the list was loaded
      return Response.json({ ok: true });
    },
  });
  await user.click(await screen.findByRole("button", { name: "Notices: 2" }));
  await user.click(await screen.findByRole("button", { name: "Remove all" }));
  // In the list, and as a toast.
  expect(await screen.findAllByText("New order AM-000003")).toHaveLength(2);
  const removed = vi
    .mocked(fetch)
    .mock.calls.map(([input]) => input as Request)
    .find((request) => request.method === "DELETE");
  expect(new URL(removed?.url ?? "").searchParams.get("upTo")).toBe(notice(2).id);
});

function Dialog({ dirty }: { dirty: boolean }) {
  const [open, setOpen] = useState(true);
  if (!open) return <p>Closed</p>;
  return (
    <FormDialog
      title="Add slot"
      saving={false}
      dirty={dirty}
      onSubmit={() => {}}
      onClose={() => setOpen(false)}
    >
      <input aria-label="Label" />
    </FormDialog>
  );
}

test("a form in a dialog asks before it drops what was typed", async () => {
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  const { user } = openPage("/", [{ path: "/", element: <Dialog dirty /> }], {});
  await user.click(await screen.findByRole("button", { name: "Close" }));
  await user.keyboard("{Escape}");
  expect(confirm.mock.calls).toEqual(
    Array(2).fill(["Leave without saving? Your changes will be lost."]),
  );
  expect(screen.getByRole("dialog")).toBeTruthy();
  confirm.mockReturnValue(true);
  await user.keyboard("{Escape}");
  expect(await screen.findByText("Closed")).toBeTruthy();
});

test("a form in a dialog that wasn't changed just closes", async () => {
  const confirm = vi.spyOn(window, "confirm");
  const { user } = openPage("/", [{ path: "/", element: <Dialog dirty={false} /> }], {});
  await user.click(await screen.findByRole("button", { name: "Close" }));
  expect(await screen.findByText("Closed")).toBeTruthy();
  expect(confirm).not.toHaveBeenCalled();
});

test("a customer's orders are one tap away", async () => {
  const customer = {
    name: "Asha Rao",
    phone: "+919876543210",
    isBlocked: true,
    createdAt: "2026-12-21T10:00:00.000Z",
  };
  openPage("/", [{ path: "/", Component: CustomersPage }], {
    "GET /admin/customers": {
      items: [
        { ...customer, id: "6b2a29014ea82c0bfb3e31b1", orderCount: 2 },
        { ...customer, id: "6b2a29014ea82c0bfb3e31b2", orderCount: 0 },
      ],
      page: 1,
      total: 2,
      hasMore: false,
    },
  });
  const link = await screen.findByRole("link", { name: "2 orders" });
  expect(link.getAttribute("href")).toBe("/admin/orders?q=9876543210");
  expect(screen.queryByRole("link", { name: "0 orders" })).toBeNull();
});
