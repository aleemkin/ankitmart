import { describe, expect, test } from "vitest";
import { formatPaise, rupeesToPaise } from "#shared";

describe("formatPaise", () => {
  test("hides paise for whole rupees", () => {
    expect(formatPaise(10000)).toBe("₹100");
  });

  test("shows two decimals when there are paise", () => {
    expect(formatPaise(12350)).toBe("₹123.50");
    expect(formatPaise(5)).toBe("₹0.05");
  });

  test("groups digits the Indian way", () => {
    expect(formatPaise(10000000)).toBe("₹1,00,000");
  });
});

describe("rupeesToPaise", () => {
  test("converts without floating point errors", () => {
    expect(rupeesToPaise(49.5)).toBe(4950);
    expect(rupeesToPaise(0.29)).toBe(29);
    expect(rupeesToPaise(19.99)).toBe(1999);
  });
});
