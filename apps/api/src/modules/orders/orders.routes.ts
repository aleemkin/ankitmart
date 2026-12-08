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
  SubmitPaymentBody,
  Tracking,
} from "#shared";
import { objectId } from "../../lib/mongo.ts";
import { orderLimit } from "../../lib/rate-limit.ts";
import { defineRoute } from "../../lib/route.ts";
import { trackOrder } from "../admin/location.service.ts";
import { placeOrder, quoteCart } from "./checkout.service.ts";
import { toOrders } from "./order.mapper.ts";
import { cancelMyOrder, getMyOrder, listMyOrders, submitUpiPayment } from "./orders.service.ts";

export const ordersRouter = Router();

const ById = z.object({ id: Id });
const one = async (order: Parameters<typeof toOrders>[0][number]) => {
  const [result] = await toOrders([order]);
  if (!result) throw new Error("Order wasn't mapped");
  return result;
};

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
  handler: async ({ auth, body }) => one((await placeOrder(objectId(auth.userId), body)).order),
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
    return { ...page, items: await toOrders(page.items) };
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
    one(await getMyOrder(objectId(auth.userId), objectId(params.id, "Order"))),
});

defineRoute(ordersRouter, {
  method: "post",
  path: "/orders/:id/payment",
  summary: "Send the UPI reference (UTR). Once per order",
  tags: ["Orders"],
  auth: "user",
  params: ById,
  body: SubmitPaymentBody,
  response: Order,
  handler: async ({ auth, params, body }) =>
    one(await submitUpiPayment(objectId(auth.userId), objectId(params.id, "Order"), body.utr)),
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
    one(await cancelMyOrder(objectId(auth.userId), objectId(params.id, "Order"), body.reason)),
});

defineRoute(ordersRouter, {
  method: "get",
  path: "/orders/:id/tracking",
  summary: "Where the delivery is, while the order is out for delivery",
  tags: ["Orders"],
  auth: "user",
  params: ById,
  response: Tracking,
  handler: ({ auth, params }) => trackOrder(objectId(auth.userId), objectId(params.id, "Order")),
});
