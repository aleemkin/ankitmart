import { Router } from "express";
import {
  AdminOrder,
  AdminOrderList,
  AdminOrderPage,
  AdminOrderQuery,
  AdminStatusBody,
  CollectPaymentBody,
  DeliverBody,
  RefundDoneBody,
  TodaysDeliveries,
} from "#shared";
import { ById, defineRoute } from "../../lib/route.ts";
import { toAdminOrder, toAdminOrders } from "./order.mapper.ts";
import {
  changeStatus,
  countTomorrow,
  getOrder,
  listOrders,
  markDelivered,
  todaysDeliveries,
} from "./orders.admin.service.ts";
import {
  collectPayment,
  listPendingRefunds,
  listUnsettledPayments,
  markRefundDone,
  rejectPayment,
  verifyPayment,
} from "./payments.admin.service.ts";

export const ordersAdminRouter = Router();

const tags = ["Admin: orders"];

defineRoute(ordersAdminRouter, {
  method: "get",
  path: "/admin/orders",
  summary:
    "All orders, newest first, by status, the day due or delivered, or a search for the order number, name, phone or UTR",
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
  summary:
    "Open orders due today or earlier, Express first, then by slot, and how many are due tomorrow",
  tags,
  auth: "admin",
  response: TodaysDeliveries,
  handler: async () => ({
    items: await toAdminOrders(await todaysDeliveries()),
    tomorrow: await countTomorrow(),
  }),
});

defineRoute(ordersAdminRouter, {
  method: "get",
  path: "/admin/payments/unsettled",
  summary: "Delivered orders whose UPI payment is still to check, or wasn't found, oldest first",
  tags,
  auth: "admin",
  response: AdminOrderList,
  handler: async () => ({ items: await toAdminOrders(await listUnsettledPayments()) }),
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
  handler: async ({ params }) => toAdminOrder(await getOrder(params.id)),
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
  handler: async ({ params, body }) => toAdminOrder(await changeStatus(params.id, body)),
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
    toAdminOrder(await markDelivered(params.id, body.collectedVia)),
});

defineRoute(ordersAdminRouter, {
  method: "post",
  path: "/admin/orders/:id/payment/verify",
  summary: "The UPI payment arrived, also after it was marked as not found",
  tags,
  auth: "admin",
  params: ById,
  response: AdminOrder,
  handler: async ({ params }) => toAdminOrder(await verifyPayment(params.id)),
});

defineRoute(ordersAdminRouter, {
  method: "post",
  path: "/admin/orders/:id/payment/reject",
  summary: "The UPI payment didn't arrive",
  tags,
  auth: "admin",
  params: ById,
  response: AdminOrder,
  handler: async ({ params }) => toAdminOrder(await rejectPayment(params.id)),
});

defineRoute(ordersAdminRouter, {
  method: "post",
  path: "/admin/orders/:id/payment/collect",
  summary: "The money of a delivered order was collected later, after its UTR was rejected",
  tags,
  auth: "admin",
  params: ById,
  body: CollectPaymentBody,
  response: AdminOrder,
  handler: async ({ params, body }) =>
    toAdminOrder(await collectPayment(params.id, body.collectedVia)),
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
  handler: async ({ params, body }) => toAdminOrder(await markRefundDone(params.id, body.note)),
});
