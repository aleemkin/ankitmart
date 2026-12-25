import { Router } from "express";
import { z } from "zod";
import {
  AdminProduct,
  AdminProductPage,
  AdminProductQuery,
  ProductInput,
  StockAdjustBody,
  StockResult,
} from "#shared";
import { ById, defineRoute, IdParam } from "../../lib/route.ts";
import {
  adjustStock,
  createProduct,
  getProductById,
  listAllProducts,
  updateProduct,
} from "./products.admin.service.ts";
import { toAdminProduct } from "./products.service.ts";

export const productsAdminRouter = Router();

const tags = ["Admin: catalog"];

defineRoute(productsAdminRouter, {
  method: "get",
  path: "/admin/products",
  summary: "All products, 20 per page",
  tags,
  auth: "admin",
  query: AdminProductQuery,
  response: AdminProductPage,
  handler: async ({ query }) => {
    const page = await listAllProducts(query);
    return { ...page, items: page.items.map(toAdminProduct) };
  },
});

defineRoute(productsAdminRouter, {
  method: "get",
  path: "/admin/products/:id",
  summary: "One product, with switched-off sizes",
  tags,
  auth: "admin",
  params: ById,
  response: AdminProduct,
  handler: async ({ params }) => toAdminProduct(await getProductById(params.id)),
});

defineRoute(productsAdminRouter, {
  method: "post",
  path: "/admin/products",
  summary: "Add a product",
  tags,
  auth: "admin",
  body: ProductInput,
  response: AdminProduct,
  status: 201,
  handler: async ({ body }) => toAdminProduct(await createProduct(body)),
});

defineRoute(productsAdminRouter, {
  method: "put",
  path: "/admin/products/:id",
  summary: "Save a product. Stock is changed only with the stock route",
  tags,
  auth: "admin",
  params: ById,
  body: ProductInput,
  response: AdminProduct,
  handler: async ({ params, body }) => toAdminProduct(await updateProduct(params.id, body)),
});

defineRoute(productsAdminRouter, {
  method: "post",
  path: "/admin/products/:id/variants/:variantId/stock",
  summary: "Add or remove stock that isn't in an order, or set it to 0",
  tags,
  auth: "admin",
  params: z.object({ id: IdParam, variantId: IdParam }),
  body: StockAdjustBody,
  response: StockResult,
  handler: async ({ params, body }) => ({
    stock: await adjustStock(params.id, params.variantId, body),
  }),
});
