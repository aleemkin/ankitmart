import { QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, type RouteObject, RouterProvider } from "react-router";
import { toast } from "sonner";
import { afterEach, vi } from "vitest";
import type { AdminOrder, Order, Settings } from "#shared";
import { Toaster } from "@/components/ui/sonner.tsx";
import { queryClient } from "@/lib/query.ts";

// What jsdom doesn't have, but the components use.
window.matchMedia ??= (query) =>
  ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }) as never;
Element.prototype.scrollIntoView ??= () => {};
Element.prototype.hasPointerCapture ??= () => false;
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

afterEach(() => {
  cleanup();
  toast.dismiss();
  queryClient.clear();
  localStorage.clear();
  vi.unstubAllGlobals();
});

type Answer = unknown | ((body: string) => Response);

/**
 * Opens a page against a fake API. `api` maps "GET /orders/1" to what it answers: JSON, or a
 * function of the request body for anything else. Returns what was sent besides reads.
 */
export function openPage(path: string, routes: RouteObject[], api: Record<string, Answer>) {
  const sent: { request: string; body: string }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const call = input instanceof Request ? input : new Request(input, init);
      const request = `${call.method} ${new URL(call.url).pathname}`;
      const body = await call.text();
      if (call.method !== "GET") sent.push({ request, body });
      if (!(request in api)) return refusal(404, "NOT_FOUND", `The test has no ${request}`);
      const answer = api[request];
      return typeof answer === "function" ? answer(body) : Response.json(answer);
    }),
  );
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster />
    </QueryClientProvider>,
  );
  return { user: userEvent.setup(), sent };
}

export const refusal = (status: number, code: string, message: string) =>
  Response.json({ error: { code, message } }, { status });

export const settings: Settings = {
  shopName: "AnkitMart",
  shopPhone: "+919812345678",
  upiVpa: "ankitmart@okaxis",
  codEnabled: true,
  upiEnabled: true,
  expressEnabled: true,
  minOrderValue: 9900,
  deliveryFee: 2000,
  expressFee: 3000,
  storeOpen: true,
  appTheme: "classic",
};

const AT = "2026-12-21T10:00:00.000Z";

/** A UPI order that isn't paid yet. */
export const order: Order = {
  id: "6b2a29014ea82c0bfb3e31bc",
  orderNo: "AM-7K3F9Q",
  status: "placed",
  items: [
    {
      productId: "6b2a29014ea82c0bfb3e31b1",
      variantId: "6b2a29014ea82c0bfb3e31b2",
      name: "Onions",
      variantLabel: "1 kg",
      image: null,
      price: 14100,
      mrp: 15000,
      qty: 2,
    },
  ],
  address: {
    name: "Asha Rao",
    phone: "+919876543210",
    line1: "12 Marine Drive",
    landmark: "",
    pincode: "400001",
    location: null,
  },
  delivery: { type: "slot", slot: { date: "2030-01-02", label: "5–7 PM", startTime: "17:00" } },
  amounts: { subtotal: 28200, deliveryFee: 2000, expressFee: 0, total: 30200 },
  payment: { method: "upi", status: "pending" },
  statusHistory: [{ status: "placed", at: AT, by: "customer" }],
  canCancel: true,
  upiLink: "upi://pay?pa=ankitmart%40okaxis&pn=AnkitMart&am=302.00&tn=AM-7K3F9Q&cu=INR",
  createdAt: AT,
};

export const adminOrder: AdminOrder = {
  ...order,
  customer: {
    id: "6b2a29014ea82c0bfb3e31b3",
    name: "Asha Rao",
    phone: "+919876543210",
    isBlocked: false,
  },
};
