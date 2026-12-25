import { Router } from "express";
import { Customer, CustomerPage, CustomerQuery, UpdateCustomerBody } from "#shared";
import { ById, defineRoute } from "../../lib/route.ts";
import { listCustomers, setBlocked } from "./users.admin.service.ts";

export const usersAdminRouter = Router();

defineRoute(usersAdminRouter, {
  method: "get",
  path: "/admin/customers",
  summary: "Customers, newest first, with their number of orders",
  tags: ["Admin: customers"],
  auth: "admin",
  query: CustomerQuery,
  response: CustomerPage,
  handler: ({ query }) => listCustomers(query),
});

defineRoute(usersAdminRouter, {
  method: "patch",
  path: "/admin/customers/:id",
  summary: "Block or unblock a customer. Blocking logs them out at once",
  tags: ["Admin: customers"],
  auth: "admin",
  params: ById,
  body: UpdateCustomerBody,
  response: Customer,
  handler: ({ params, body }) => setBlocked(params.id, body.isBlocked),
});
