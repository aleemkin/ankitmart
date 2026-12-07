import { Router } from "express";
import { z } from "zod";
import {
  CancelOrderBody,
  CartQuote,
  CartQuoteBody,
  Id,
  Order,
  OrderPage,
  PageQuery,
  PlaceOrderBody,
} from "#shared";
import { objectId } from "../../lib/mongo.ts";
import { orderLimit } from "../../lib/rate-limit.ts";
import { defineRoute } from "../../lib/route.ts";
import { placeOrder, quoteCart } from "./checkout.service.ts";
import { toOrder } from "./order.mapper.ts";
import { cancelMyOrder, getMyOrder, listMyOrders } from "./orders.service.ts";

export const ordersRouter = Router();

const ById = z.object({ id: Id });

defineRoute(ordersRouter, {
  method: "post",
  path: "/cart/quote",
  summary: "Real prices, stock and availability of a cart, and whether it can be ordered",
  tags: ["Orders"],
  body: CartQuoteBody,
  response: CartQuote,
  handler: ({ body }) => quoteCart(body),
});

defineRoute(ordersRouter, {
  method: "post",
  path: "/orders",
  summary: "Place an order. Sending the same idempotency key again returns the same order",
  tags: ["Orders"],
  auth: "user",
  middleware: [orderLimit],
  body: PlaceOrderBody,
  response: Order,
  status: 201,
  handler: async ({ auth, body }) => toOrder((await placeOrder(objectId(auth.userId), body)).order),
});

defineRoute(ordersRouter, {
  method: "get",
  path: "/orders",
  summary: "The customer's orders, newest first",
  tags: ["Orders"],
  auth: "user",
  query: PageQuery,
  response: OrderPage,
  handler: async ({ auth, query }) => {
    const page = await listMyOrders(objectId(auth.userId), query.page);
    return { ...page, items: page.items.map(toOrder) };
  },
});

defineRoute(ordersRouter, {
  method: "get",
  path: "/orders/:id",
  summary: "One of the customer's orders",
  tags: ["Orders"],
  auth: "user",
  params: ById,
  response: Order,
  handler: async ({ auth, params }) =>
    toOrder(await getMyOrder(objectId(auth.userId), objectId(params.id, "Order"))),
});

defineRoute(ordersRouter, {
  method: "post",
  path: "/orders/:id/cancel",
  summary: "Cancel an order that isn't packed yet",
  tags: ["Orders"],
  auth: "user",
  params: ById,
  body: CancelOrderBody,
  response: Order,
  handler: async ({ auth, params, body }) =>
    toOrder(await cancelMyOrder(objectId(auth.userId), objectId(params.id, "Order"), body.reason)),
});
