import { describe, expect, test } from "vitest";
import { api, PINCODE, seedShop } from "./helpers.ts";

describe("POST /cart/quote", () => {
  test("marks lines that can't be ordered as they are", async () => {
    const shop = await seedShop();
    const res = await api()
      .post("/cart/quote")
      .send({ pincode: PINCODE, items: [shop.rice1kg(2), shop.rice5kg(3), shop.sugar1kg()] });

    expect(res.status).toBe(200);
    expect(res.body.lines.map((l: { problem: string | null }) => l.problem)).toEqual([
      null,
      "not_enough_stock",
      "not_in_pincode",
    ]);
    expect(res.body.subtotal).toBe(24000);
    expect(res.body.total).toBe(24000 + 2000);
    expect(res.body.canOrder).toBe(false);
    expect(res.body.blockers).toEqual(["items_need_attention"]);
  });

  test("shows what's missing to reach the minimum order", async () => {
    const shop = await seedShop({ minOrderValue: 50000 });
    const res = await api()
      .post("/cart/quote")
      .send({ pincode: PINCODE, items: [shop.salt1kg()] });

    expect(res.body.blockers).toEqual(["below_min_order"]);
    expect(res.body.minOrderValue - res.body.subtotal).toBe(50000 - 2800);
  });

  test("a closed shop or an unserved pincode can't order", async () => {
    const shop = await seedShop({ storeOpen: false });
    const res = await api()
      .post("/cart/quote")
      .send({ pincode: "110001", items: [shop.salt1kg()] });

    expect(res.body.canOrder).toBe(false);
    expect(res.body.blockers).toEqual(["store_closed", "pincode_not_served"]);
  });
});
