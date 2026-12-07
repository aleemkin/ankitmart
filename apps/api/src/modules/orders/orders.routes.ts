import { Router } from "express";
import { CartQuote, CartQuoteBody } from "#shared";
import { defineRoute } from "../../lib/route.ts";
import { quoteCart } from "./checkout.service.ts";

export const ordersRouter = Router();

defineRoute(ordersRouter, {
  method: "post",
  path: "/cart/quote",
  summary: "Real prices, stock and availability of a cart, and whether it can be ordered",
  tags: ["Orders"],
  body: CartQuoteBody,
  response: CartQuote,
  handler: ({ body }) => quoteCart(body),
});
