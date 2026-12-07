import { Router } from "express";
import { z } from "zod";
import {
  AdminProduct,
  AdminProductPage,
  AdminProductQuery,
  Banner,
  BannerInput,
  BannerList,
  Category,
  CategoryInput,
  CategoryList,
  CreatePincodeBody,
  Id,
  Pincode,
  PincodeCode,
  PincodeList,
  ProductInput,
  Slot,
  SlotInput,
  SlotList,
  StockAdjustBody,
  StockResult,
  UpdatePincodeBody,
} from "#shared";
import { objectId } from "../../lib/mongo.ts";
import { defineRoute } from "../../lib/route.ts";
import {
  adjustStock,
  createBanner,
  createCategory,
  createPincode,
  createProduct,
  createSlot,
  getProductById,
  listAllBanners,
  listAllCategories,
  listAllProducts,
  listAllSlots,
  listPincodes,
  updateBanner,
  updateCategory,
  updatePincode,
  updateProduct,
  updateSlot,
} from "./catalog.admin.service.ts";
import type { PincodeDoc } from "./catalog.models.ts";
import { toAdminProduct, toBanner, toCategory, toSlot } from "./catalog.service.ts";

export const catalogAdminRouter = Router();

const ById = z.object({ id: Id });
const toPincode = (p: PincodeDoc) => ({
  code: p.code,
  area: p.area,
  isActive: p.isActive,
  pin: p.pin ? { lat: p.pin.lat, lng: p.pin.lng } : null,
});

// ── Pincodes ─────────────────────────────────────────────────────────────────────────────────

defineRoute(catalogAdminRouter, {
  method: "get",
  path: "/admin/pincodes",
  summary: "All pincodes, including switched-off ones",
  tags: ["Admin: catalog"],
  auth: "admin",
  response: PincodeList,
  handler: async () => ({ items: (await listPincodes()).map(toPincode) }),
});

defineRoute(catalogAdminRouter, {
  method: "post",
  path: "/admin/pincodes",
  summary: "Add a pincode, optionally to every product",
  tags: ["Admin: catalog"],
  auth: "admin",
  body: CreatePincodeBody,
  response: Pincode,
  status: 201,
  handler: async ({ body }) => toPincode(await createPincode(body)),
});

defineRoute(catalogAdminRouter, {
  method: "patch",
  path: "/admin/pincodes/:code",
  summary: "Rename a pincode's area, switch it on or off, or pin it on the map",
  tags: ["Admin: catalog"],
  auth: "admin",
  params: z.object({ code: PincodeCode }),
  body: UpdatePincodeBody,
  response: Pincode,
  handler: async ({ params, body }) => toPincode(await updatePincode(params.code, body)),
});

// ── Categories ───────────────────────────────────────────────────────────────────────────────

defineRoute(catalogAdminRouter, {
  method: "get",
  path: "/admin/categories",
  summary: "All categories, including switched-off ones",
  tags: ["Admin: catalog"],
  auth: "admin",
  response: CategoryList,
  handler: async () => ({ items: (await listAllCategories()).map(toCategory) }),
});

defineRoute(catalogAdminRouter, {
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

defineRoute(catalogAdminRouter, {
  method: "put",
  path: "/admin/categories/:id",
  summary: "Save a category",
  tags: ["Admin: catalog"],
  auth: "admin",
  params: ById,
  body: CategoryInput,
  response: Category,
  handler: async ({ params, body }) =>
    toCategory(await updateCategory(objectId(params.id, "Category"), body)),
});

// ── Products ─────────────────────────────────────────────────────────────────────────────────

defineRoute(catalogAdminRouter, {
  method: "get",
  path: "/admin/products",
  summary: "All products, 20 per page",
  tags: ["Admin: catalog"],
  auth: "admin",
  query: AdminProductQuery,
  response: AdminProductPage,
  handler: async ({ query }) => {
    const page = await listAllProducts(query);
    return { ...page, items: page.items.map(toAdminProduct) };
  },
});

defineRoute(catalogAdminRouter, {
  method: "get",
  path: "/admin/products/:id",
  summary: "One product, with switched-off sizes",
  tags: ["Admin: catalog"],
  auth: "admin",
  params: ById,
  response: AdminProduct,
  handler: async ({ params }) =>
    toAdminProduct(await getProductById(objectId(params.id, "Product"))),
});

defineRoute(catalogAdminRouter, {
  method: "post",
  path: "/admin/products",
  summary: "Add a product",
  tags: ["Admin: catalog"],
  auth: "admin",
  body: ProductInput,
  response: AdminProduct,
  status: 201,
  handler: async ({ body }) => toAdminProduct(await createProduct(body)),
});

defineRoute(catalogAdminRouter, {
  method: "put",
  path: "/admin/products/:id",
  summary: "Save a product. Stock is changed only with the stock route",
  tags: ["Admin: catalog"],
  auth: "admin",
  params: ById,
  body: ProductInput,
  response: AdminProduct,
  handler: async ({ params, body }) =>
    toAdminProduct(await updateProduct(objectId(params.id, "Product"), body)),
});

defineRoute(catalogAdminRouter, {
  method: "post",
  path: "/admin/products/:id/variants/:variantId/stock",
  summary: "Add or remove stock that isn't in an order, or set it to 0",
  tags: ["Admin: catalog"],
  auth: "admin",
  params: z.object({ id: Id, variantId: Id }),
  body: StockAdjustBody,
  response: StockResult,
  handler: async ({ params, body }) => ({
    stock: await adjustStock(
      objectId(params.id, "Product"),
      objectId(params.variantId, "Product"),
      body,
    ),
  }),
});

// ── Banners ──────────────────────────────────────────────────────────────────────────────────

defineRoute(catalogAdminRouter, {
  method: "get",
  path: "/admin/banners",
  summary: "All banners, including switched-off and expired ones",
  tags: ["Admin: catalog"],
  auth: "admin",
  response: BannerList,
  handler: async () => ({ items: (await listAllBanners()).map(toBanner) }),
});

defineRoute(catalogAdminRouter, {
  method: "post",
  path: "/admin/banners",
  summary: "Add a banner",
  tags: ["Admin: catalog"],
  auth: "admin",
  body: BannerInput,
  response: Banner,
  status: 201,
  handler: async ({ body }) => toBanner(await createBanner(body)),
});

defineRoute(catalogAdminRouter, {
  method: "put",
  path: "/admin/banners/:id",
  summary: "Save a banner",
  tags: ["Admin: catalog"],
  auth: "admin",
  params: ById,
  body: BannerInput,
  response: Banner,
  handler: async ({ params, body }) =>
    toBanner(await updateBanner(objectId(params.id, "Banner"), body)),
});

// ── Slots ────────────────────────────────────────────────────────────────────────────────────

defineRoute(catalogAdminRouter, {
  method: "get",
  path: "/admin/slots",
  summary: "All delivery slots, including switched-off ones",
  tags: ["Admin: catalog"],
  auth: "admin",
  response: SlotList,
  handler: async () => ({ items: (await listAllSlots()).map(toSlot) }),
});

defineRoute(catalogAdminRouter, {
  method: "post",
  path: "/admin/slots",
  summary: "Add a delivery slot",
  tags: ["Admin: catalog"],
  auth: "admin",
  body: SlotInput,
  response: Slot,
  status: 201,
  handler: async ({ body }) => toSlot(await createSlot(body)),
});

defineRoute(catalogAdminRouter, {
  method: "put",
  path: "/admin/slots/:id",
  summary: "Save a delivery slot",
  tags: ["Admin: catalog"],
  auth: "admin",
  params: ById,
  body: SlotInput,
  response: Slot,
  handler: async ({ params, body }) => toSlot(await updateSlot(objectId(params.id, "Slot"), body)),
});
