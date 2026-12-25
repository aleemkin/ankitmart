import { Router } from "express";
import { z } from "zod";
import { PincodeCode, Product, ProductPage, ProductQuery, Slug } from "#shared";
import { defineRoute } from "../../lib/route.ts";
import { getProduct, listProducts, toProduct } from "./products.service.ts";

/** What anyone can see, logged in or not. */
export const productsRouter = Router();

defineRoute(productsRouter, {
  method: "get",
  path: "/products",
  summary: "Products, 20 per page. Without a pincode, all products are listed",
  tags: ["Catalog"],
  query: ProductQuery,
  response: ProductPage,
  handler: async ({ query }) => {
    const page = await listProducts(query);
    return { ...page, items: page.items.map(toProduct) };
  },
});

defineRoute(productsRouter, {
  method: "get",
  path: "/products/:slug",
  summary: "One product",
  tags: ["Catalog"],
  params: z.object({ slug: Slug }),
  query: z.object({ pincode: PincodeCode.optional() }),
  response: Product,
  handler: async ({ params, query }) => toProduct(await getProduct(params.slug, query.pincode)),
});
