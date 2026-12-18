import { describe, expect, test } from "vitest";
import { safeNext } from "../src/features/shop/auth/next.ts";
import { discountPercent, formatAddress, formatDay, plural } from "../src/lib/format.ts";

describe("after login", () => {
  test("goes back to a page on this site", () => {
    expect(safeNext("/checkout")).toBe("/checkout");
    expect(safeNext("/orders/abc?x=1")).toBe("/orders/abc?x=1");
  });

  test("never to another website", () => {
    for (const next of [
      "https://evil.example",
      "//evil.example",
      "/\\evil.example",
      "javascript:alert(1)",
      null,
      "",
      "/login?next=/x",
    ]) {
      expect(safeNext(next)).toBe("/");
    }
  });
});

test("discounts and words", () => {
  expect(discountPercent(12000, 15000)).toBe(20);
  expect(discountPercent(15000, 15000)).toBe(0);
  expect(discountPercent(14950, 15000)).toBe(0); // under 1%
  expect(
    formatAddress({ line1: "12 Church Street", landmark: "near the park", pincode: "400001" }),
  ).toBe("12 Church Street, near the park – 400001");
  expect(plural(1, "order")).toBe("1 order");
  expect(plural(0, "order")).toBe("0 orders");
  expect(formatDay("2026-12-19")).toBe("Sat, 19 Dec");
});
