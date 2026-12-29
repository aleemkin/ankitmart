import { z } from "zod";
import { Id, Paise, PincodeCode, Quantity } from "./common.ts";
import { DeliveryType } from "./order-states.ts";

/** The most of one product size in one order. */
export const MAX_ITEM_QTY = 50;
/** The most different product sizes in one cart or order. */
export const MAX_CART_LINES = 300;

export const CartItemInput = z
  .object({
    productId: Id,
    variantId: Id,
    qty: z.number().int().min(1).max(MAX_ITEM_QTY),
  })
  .meta({ id: "CartItemInput" });
export type CartItemInput = z.infer<typeof CartItemInput>;

export const CartQuoteBody = z
  .object({
    pincode: PincodeCode,
    items: z.array(CartItemInput).min(1).max(MAX_CART_LINES),
    deliveryType: DeliveryType.default("slot"),
  })
  .meta({ id: "CartQuoteBody" });
export type CartQuoteBody = z.input<typeof CartQuoteBody>;

export const CartLineProblem = z
  .enum(["unavailable", "not_in_pincode", "out_of_stock", "not_enough_stock"])
  .meta({ id: "CartLineProblem" });
export type CartLineProblem = z.infer<typeof CartLineProblem>;

export const CartLine = z
  .object({
    productId: Id,
    variantId: Id,
    name: z.string(),
    variantLabel: z.string(),
    image: z.url().nullable(),
    price: Paise,
    mrp: Paise,
    qty: Quantity,
    /** Units that can be ordered right now. */
    stock: Quantity,
    /** Why this line can't be ordered as it is, or null if it can. */
    problem: CartLineProblem.nullable(),
  })
  .meta({ id: "CartLine" });
export type CartLine = z.infer<typeof CartLine>;

/** Reasons the whole cart can't be ordered yet. */
export const QuoteBlocker = z
  .enum([
    "items_need_attention",
    "below_min_order",
    "store_closed",
    "pincode_not_served",
    "express_unavailable",
  ])
  .meta({ id: "QuoteBlocker" });
export type QuoteBlocker = z.infer<typeof QuoteBlocker>;

export const CartQuote = z
  .object({
    lines: z.array(CartLine),
    subtotal: Paise,
    deliveryFee: Paise,
    expressFee: Paise,
    total: Paise,
    minOrderValue: Paise,
    /** True when Place order can be enabled. */
    canOrder: z.boolean(),
    blockers: z.array(QuoteBlocker),
  })
  .meta({ id: "CartQuote" });
export type CartQuote = z.infer<typeof CartQuote>;
