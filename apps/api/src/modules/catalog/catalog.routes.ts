import { Router } from "express";
import { z } from "zod";
import {
  BannerList,
  CategoryList,
  DeliveryOptions,
  PincodeCheck,
  PincodeCode,
  Product,
  ProductPage,
  ProductQuery,
  ServedAreaList,
  Slug,
} from "#shared";
import { defineRoute } from "../../lib/route.ts";
import {
  checkPincode,
  deliveryOptions,
  getProduct,
  listBanners,
  listCategories,
  listProducts,
  servedAreas,
  toBanner,
  toCategory,
  toProduct,
} from "./catalog.service.ts";

/** What anyone can see, logged in or not. */
export const catalogRouter = Router();

defineRoute(catalogRouter, {
  method: "get",
  path: "/pincodes",
  summary: "The areas the shop delivers to, for picking a delivery location",
  tags: ["Catalog"],
  response: ServedAreaList,
  handler: () => servedAreas(),
});

defineRoute(catalogRouter, {
  method: "get",
  path: "/pincodes/check/:code",
  summary: "Whether the shop delivers to a pincode",
  tags: ["Catalog"],
  params: z.object({ code: PincodeCode }),
  response: PincodeCheck,
  handler: ({ params }) => checkPincode(params.code),
});

defineRoute(catalogRouter, {
  method: "get",
  path: "/banners",
  summary: "Banners to show on the home page now",
  tags: ["Catalog"],
  response: BannerList,
  handler: async () => ({ items: (await listBanners()).map(toBanner) }),
});

defineRoute(catalogRouter, {
  method: "get",
  path: "/categories",
  summary: "Active categories, in their order",
  tags: ["Catalog"],
  response: CategoryList,
  handler: async () => ({ items: (await listCategories()).map(toCategory) }),
});

defineRoute(catalogRouter, {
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

defineRoute(catalogRouter, {
  method: "get",
  path: "/products/:slug",
  summary: "One product",
  tags: ["Catalog"],
  params: z.object({ slug: Slug }),
  query: z.object({ pincode: PincodeCode.optional() }),
  response: Product,
  handler: async ({ params, query }) => toProduct(await getProduct(params.slug, query.pincode)),
});

defineRoute(catalogRouter, {
  method: "get",
  path: "/slots",
  summary: "Delivery slots that can be chosen now, and whether Express is on",
  tags: ["Catalog"],
  response: DeliveryOptions,
  handler: () => deliveryOptions(),
});
