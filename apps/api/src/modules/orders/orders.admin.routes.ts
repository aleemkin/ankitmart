import { Router } from "express";
import { z } from "zod";
import {
  AdminOrder,
  AdminOrderList,
  AdminOrderPage,
  AdminOrderQuery,
  AdminStatusBody,
  DeliverBody,
  Id,
  RefundDoneBody,
} from "#shared";
import { objectId } from "../../lib/mongo.ts";
import { defineRoute } from "../../lib/route.ts";
import { toAdminOrder, toAdminOrders } from "./order.mapper.ts";
import {
  changeStatus,
  getOrder,
  listOrders,
  listPendingRefunds,
  markDelivered,
  markRefundDone,
  rejectPayment,
  todaysDeliveries,
  verifyPayment,
} from "./orders.admin.service.ts";

export const ordersAdminRouter = Router();

const ById = z.object({ id: Id });
const tags = ["Admin: orders"];
const orderId = (id: string) => objectId(id, "Order");

defineRoute(ordersAdminRouter, {
  method: "get",
  path: "/admin/orders",
  summary: "All orders, newest first, by status or delivery date",
  tags,
  auth: "admin",
  query: AdminOrderQuery,
  response: AdminOrderPage,
  handler: async ({ query }) => {
    const page = await listOrders(query);
    return { ...page, items: await toAdminOrders(page.items) };
  },
});

defineRoute(ordersAdminRouter, {
  method: "get",
  path: "/admin/deliveries/today",
  summary: "Open orders due today or earlier: Express first, then by slot",
  tags,
  auth: "admin",
  response: AdminOrderList,
  handler: async () => ({ items: await toAdminOrders(await todaysDeliveries()) }),
});

defineRoute(ordersAdminRouter, {
  method: "get",
  path: "/admin/refunds",
  summary: "Cancelled orders whose UPI payment has to be sent back",
  tags,
  auth: "admin",
  response: AdminOrderList,
  handler: async () => ({ items: await toAdminOrders(await listPendingRefunds()) }),
});

defineRoute(ordersAdminRouter, {
  method: "get",
  path: "/admin/orders/:id",
  summary: "One order",
  tags,
  auth: "admin",
  params: ById,
  response: AdminOrder,
  handler: async ({ params }) => toAdminOrder(await getOrder(orderId(params.id))),
});

defineRoute(ordersAdminRouter, {
  method: "patch",
  path: "/admin/orders/:id/status",
  summary: "Move the order forward, or cancel it with a reason",
  tags,
  auth: "admin",
  params: ById,
  body: AdminStatusBody,
  response: AdminOrder,
  handler: async ({ params, body }) => toAdminOrder(await changeStatus(orderId(params.id), body)),
});

defineRoute(ordersAdminRouter, {
  method: "post",
  path: "/admin/orders/:id/deliver",
  summary: "Mark the order delivered, with how the money was collected",
  tags,
  auth: "admin",
  params: ById,
  body: DeliverBody,
  response: AdminOrder,
  handler: async ({ params, body }) =>
    toAdminOrder(await markDelivered(orderId(params.id), body.collectedVia)),
});

defineRoute(ordersAdminRouter, {
  method: "post",
  path: "/admin/orders/:id/payment/verify",
  summary: "The UPI payment arrived",
  tags,
  auth: "admin",
  params: ById,
  response: AdminOrder,
  handler: async ({ params }) => toAdminOrder(await verifyPayment(orderId(params.id))),
});

defineRoute(ordersAdminRouter, {
  method: "post",
  path: "/admin/orders/:id/payment/reject",
  summary: "The UPI payment didn't arrive",
  tags,
  auth: "admin",
  params: ById,
  response: AdminOrder,
  handler: async ({ params }) => toAdminOrder(await rejectPayment(orderId(params.id))),
});

defineRoute(ordersAdminRouter, {
  method: "post",
  path: "/admin/orders/:id/refund",
  summary: "The refund was sent to the customer",
  tags,
  auth: "admin",
  params: ById,
  body: RefundDoneBody,
  response: AdminOrder,
  handler: async ({ params, body }) =>
    toAdminOrder(await markRefundDone(orderId(params.id), body.note)),
});
