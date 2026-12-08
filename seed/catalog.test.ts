import { slugify } from "@ankitmart/api/lib/mongo.ts";
import { expect, test } from "vitest";
import { ProductInput } from "../shared/index.ts";
import { parseCatalog } from "./catalog.ts";

const catalog = parseCatalog();

test("the sample shop has 100 products in the shop, in 8 categories", () => {
  expect(catalog.categories).toHaveLength(8);
  expect(catalog.products.filter((p) => !p.hidden)).toHaveLength(100);
});

test("every sample product is one the API would accept", () => {
  for (const p of catalog.products) {
    const result = ProductInput.safeParse({
      name: p.name,
      categoryId: "a".repeat(24),
      pincodes: p.pincodes ?? ["400001"],
      variants: p.variants,
    });
    expect(result.success, `${p.name}: ${result.error?.issues[0]?.message}`).toBe(true);
  }
  const slugs = catalog.products.map((p) => slugify(p.name));
  expect(new Set(slugs).size).toBe(slugs.length);
});

test("a line that can't be read stops the seed with that line", () => {
  expect(() => parseCatalog("# Snacks | #db2777\nChips | 52 g 20/20")).toThrow(
    "Can't read the size",
  );
});
