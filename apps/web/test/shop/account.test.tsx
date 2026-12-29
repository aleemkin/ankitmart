import { screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { AccountPage } from "@/features/shop/account/AccountPage.tsx";
import { DeleteAccountPage } from "@/features/shop/account/DeleteAccountPage.tsx";
import { RequireLogin } from "@/features/shop/auth/RequireLogin.tsx";
import { keys } from "@/features/shop/queries.ts";
import { OFFLINE } from "@/lib/api.ts";
import { queryClient } from "@/lib/query.ts";
import { customerSession } from "@/lib/session.ts";
import { openPage, order, refusal } from "../render.tsx";

const { name, phone } = order.address;

/** The account page of a logged-in customer, in the same place as on the real site. */
function openAccount(logout: unknown) {
  customerSession.signIn({ accessToken: "token", expiresAt: "2030-01-01T00:00:00.000Z" });
  return openPage(
    "/account",
    [
      { path: "/", element: <h1>Home</h1> },
      { path: "/login", element: <h1>Log in</h1> },
      { Component: RequireLogin, children: [{ path: "/account", Component: AccountPage }] },
    ],
    {
      "GET /me": { id: "6b2a29014ea82c0bfb3e31b3", name, phone },
      "GET /addresses": { items: [] },
      "POST /auth/logout": logout,
    },
  );
}

test("logging out says so and opens the home page", async () => {
  const { user, sent } = openAccount({});
  await user.click(await screen.findByRole("button", { name: "Log out" }));
  expect(await screen.findByText("You're logged out")).toBeTruthy();
  expect(await screen.findByRole("heading", { name: "Home" })).toBeTruthy();
  expect(customerSession.status).toBe("out");
  expect(sent.map((s) => s.request)).toEqual(["POST /auth/logout"]);
});

test("a failed request still logs out in this browser", async () => {
  const { user } = openAccount(() => refusal(500, "INTERNAL", "Something went wrong"));
  await user.click(await screen.findByRole("button", { name: "Log out" }));
  expect(await screen.findByText("You're logged out")).toBeTruthy();
  expect(await screen.findByRole("heading", { name: "Home" })).toBeTruthy();
  expect(customerSession.status).toBe("out");
  expect(screen.queryByText("Something went wrong")).toBeNull();
});

test("logging out works while the phone is offline", async () => {
  const { user } = openAccount(() => {
    throw new TypeError("Failed to fetch");
  });
  const button = await screen.findByRole("button", { name: "Log out" });
  window.dispatchEvent(new Event("offline"));
  try {
    await user.click(button);
    expect(await screen.findByText("You're logged out")).toBeTruthy();
    expect(customerSession.status).toBe("out");
  } finally {
    window.dispatchEvent(new Event("online"));
  }
});

test("offline, saving fails at once and says why, instead of being sent later", async () => {
  const { user } = openAccount({});
  await user.click(await screen.findByRole("button", { name: "Edit" }));
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("Failed to fetch")));
  window.dispatchEvent(new Event("offline"));
  try {
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText(OFFLINE)).toBeTruthy();
  } finally {
    window.dispatchEvent(new Event("online"));
  }
});

test("the name can be left as it is after tapping Edit", async () => {
  const { user, sent } = openAccount({});
  await user.click(await screen.findByRole("button", { name: "Edit" }));
  await user.type(screen.getByLabelText("Your name"), " changed");
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.getByText(name)).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Edit" }));
  expect(screen.getByLabelText<HTMLInputElement>("Your name").value).toBe(name);
  expect(sent).toEqual([]);
});

// ── What one customer leaves behind ──────────────────────────────────────────────────────────

const PRIVATE = [
  keys.me,
  keys.addresses,
  keys.orders,
  keys.order(order.id),
  keys.deletion,
  ["order-by-key", "a key", 1],
];
const fillCache = () => {
  for (const key of PRIVATE) queryClient.setQueryData(key, "Asha's");
  queryClient.setQueryData(keys.settings, "the shop's");
};
const kept = () => PRIVATE.filter((key) => queryClient.getQueryData(key) !== undefined);
const signIn = () =>
  customerSession.signIn({ accessToken: "token", expiresAt: "2030-01-01T00:00:00.000Z" });

test.each([
  ["Log out", () => customerSession.clear()],
  [
    "a login that expired",
    async () => {
      vi.stubGlobal("fetch", async () => refusal(401, "UNAUTHORIZED", "Please log in again"));
      await customerSession.refresh();
    },
  ],
  [
    "a logout in another tab",
    () => window.dispatchEvent(new StorageEvent("storage", { key: "am_logged_in" })),
  ],
  ["somebody else's login on top", signIn],
])("after %s nothing of the customer stays on the page", async (_, end) => {
  signIn();
  fillCache();
  expect(kept()).toEqual(PRIVATE);
  await end();
  expect(kept()).toEqual([]);
  expect(queryClient.getQueryData(keys.settings)).toBe("the shop's");
});

test("Log out in another tab forgets what was typed in the address form; an expired login doesn't", () => {
  const typed = JSON.stringify({ userId: "6b2a29014ea82c0bfb3e31b3" });
  const elsewhere = (newValue: string | null) =>
    window.dispatchEvent(new StorageEvent("storage", { key: "am_logged_in", newValue }));
  signIn();
  sessionStorage.setItem("am_address_draft", typed);
  elsewhere(null);
  expect(sessionStorage.getItem("am_address_draft")).toBe(typed);
  signIn();
  elsewhere("logged-out");
  elsewhere(null);
  expect(customerSession.status).toBe("out");
  expect(sessionStorage.getItem("am_address_draft")).toBeNull();
});

test("logging out forgets the unanswered order and what was typed in the address form", async () => {
  const { user } = openAccount({});
  const left = { key: "a key", userId: "6b2a29014ea82c0bfb3e31b3", sentAt: Date.now() };
  localStorage.setItem("am_unanswered_order", JSON.stringify(left));
  window.dispatchEvent(new StorageEvent("storage", { key: "am_unanswered_order" }));
  sessionStorage.setItem("am_address_draft", JSON.stringify({ userId: left.userId }));
  await user.click(await screen.findByRole("button", { name: "Log out" }));
  await screen.findByText("You're logged out");
  expect(localStorage.getItem("am_unanswered_order")).toBe("null");
  expect(sessionStorage.getItem("am_address_draft")).toBeNull();
});

// ── Deleting the account ─────────────────────────────────────────────────────────────────────

/** The API deletes the account at the first request, but its answer gets lost. */
function openDelete({ deleted }: { deleted: boolean }) {
  signIn();
  let tries = 0;
  const gone = () => refusal(401, "UNAUTHORIZED", "Please log in again");
  const page = openPage(
    "/account/delete",
    [
      { path: "/", element: <h1>Home</h1> },
      { path: "/account/delete", Component: DeleteAccountPage },
    ],
    {
      "GET /me/deletion": () =>
        tries > 0 && deleted ? gone() : Response.json({ allowed: true, reason: null }),
      "POST /auth/refresh": gone,
      "DELETE /me": () => {
        if (++tries === 1) throw new TypeError("Failed to fetch");
        return Response.json({ ok: true });
      },
    },
  );
  const tapDelete = () => page.user.click(screen.getByRole("button", { name: "Delete account" }));
  return { ...page, tapDelete };
}

test.each([
  // Being logged out isn't proof: a login can also end because the shop blocked the customer.
  ["had worked", true, 1, /your account is probably deleted/],
  ["hadn't arrived", false, 2, "Your account was deleted"],
])(
  "when the answer to a deletion that %s is lost, a second tap finishes it",
  async (_, deleted, deletions, told) => {
    const { user, sent, tapDelete } = openDelete({ deleted });
    await user.click(await screen.findByRole("button", { name: "Delete my account" }));
    await tapDelete();
    expect(await screen.findByText(/Your account may already be deleted/)).toBeTruthy();
    await tapDelete();
    expect(await screen.findByText(told)).toBeTruthy();
    expect(await screen.findByRole("heading", { name: "Home" })).toBeTruthy();
    expect(customerSession.status).toBe("out");
    expect(customerSession.endedByItself).toBe(false);
    expect(sent.filter((s) => s.request === "DELETE /me")).toHaveLength(deletions);
  },
);
