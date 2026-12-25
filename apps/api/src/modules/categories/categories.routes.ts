import { Router } from "express";
import { Category, CategoryInput, CategoryList } from "#shared";
import { ById, defineRoute } from "../../lib/route.ts";
import {
  createCategory,
  listAllCategories,
  listCategories,
  toCategory,
  updateCategory,
} from "./categories.service.ts";

export const categoriesRouter = Router();

defineRoute(categoriesRouter, {
  method: "get",
  path: "/categories",
  summary: "Active categories, in their order",
  tags: ["Catalog"],
  response: CategoryList,
  handler: async () => ({ items: (await listCategories()).map(toCategory) }),
});

// ── Admin ─────────────────────────────────────────────────────────────────────────────────────

defineRoute(categoriesRouter, {
  method: "get",
  path: "/admin/categories",
  summary: "All categories, including switched-off ones",
  tags: ["Admin: catalog"],
  auth: "admin",
  response: CategoryList,
  handler: async () => ({ items: (await listAllCategories()).map(toCategory) }),
});

defineRoute(categoriesRouter, {
  method: "post",
  path: "/admin/categories",
  summary: "Add a category",
  tags: ["Admin: catalog"],
  auth: "admin",
  body: CategoryInput,
  response: Category,
  status: 201,
  handler: async ({ body }) => toCategory(await createCategory(body)),
});

defineRoute(categoriesRouter, {
  method: "put",
  path: "/admin/categories/:id",
  summary: "Save a category",
  tags: ["Admin: catalog"],
  auth: "admin",
  params: ById,
  body: CategoryInput,
  response: Category,
  handler: async ({ params, body }) => toCategory(await updateCategory(params.id, body)),
});
