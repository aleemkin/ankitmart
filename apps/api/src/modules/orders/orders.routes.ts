import { Router } from "express";
import { z } from "zod";
import {
  CancelOrderBody,
  CartQuote,
  CartQuoteBody,
  Order,
  OrderPage,
  PageQuery,
  PlaceOrderBody,
  SubmitPaymentBody,
  Tracking,
} from "#shared";
import { orderLimit, orderUpdateLimit } from "../../lib/rate-limit.ts";
import { ById, defineRoute } from "../../lib/route.ts";
import { trackOrder } from "../tracking/tracking.service.ts";
import { placeOrder, quoteCart } from "./checkout.service.ts";
import { toOrder, toOrders } from "./order.mapper.ts";
import {
  cancelOrder,
  getMyOrder,
  getMyOrderByKey,
  listMyOrders,
  submitUpiPayment,
} from "./orders.service.ts";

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
  handler: async ({ auth, body }) => toOrder(await placeOrder(auth.userId, body)),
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
    const page = await listMyOrders(auth.userId, query.page);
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
  handler: async ({ auth, params }) => toOrder(await getMyOrder(auth.userId, params.id)),
});

defineRoute(ordersRouter, {
  method: "get",
  path: "/orders/by-key/:idempotencyKey",
  summary: "The order placed with this idempotency key, for a client that never got the answer",
  tags: ["Orders"],
  auth: "user",
  params: z.object({ idempotencyKey: z.uuid() }),
  response: Order,
  handler: async ({ auth, params }) =>
    toOrder(await getMyOrderByKey(auth.userId, params.idempotencyKey)),
});

defineRoute(ordersRouter, {
  method: "post",
  path: "/orders/:id/payment",
  summary: "Send the UPI reference (UTR). Once per order, also after it was cancelled",
  tags: ["Orders"],
  auth: "user",
  middleware: [orderUpdateLimit],
  params: ById,
  body: SubmitPaymentBody,
  response: Order,
  handler: async ({ auth, params, body }) =>
    toOrder(await submitUpiPayment(auth.userId, params.id, body.utr)),
});

defineRoute(ordersRouter, {
  method: "post",
  path: "/orders/:id/cancel",
  summary: "Cancel an order that isn't packed yet",
  tags: ["Orders"],
  auth: "user",
  middleware: [orderUpdateLimit],
  params: ById,
  body: CancelOrderBody,
  response: Order,
  handler: async ({ auth, params, body }) =>
    toOrder(await cancelOrder({ _id: params.id, userId: auth.userId }, "customer", body.reason)),
});

defineRoute(ordersRouter, {
  method: "get",
  path: "/orders/:id/tracking",
  summary: "Where the delivery is, while the order is out for delivery",
  tags: ["Orders"],
  auth: "user",
  params: ById,
  response: Tracking,
  handler: ({ auth, params }) => trackOrder(auth.userId, params.id),
});
