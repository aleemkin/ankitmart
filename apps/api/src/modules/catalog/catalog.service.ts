import type { QueryFilter } from "mongoose";
import type {
  AdminProduct,
  Banner as BannerDto,
  Category as CategoryDto,
  DeliveryOptions,
  PincodeCheck,
  Product as ProductDto,
  ServedAreaList,
  Slot as SlotDto,
} from "#shared";
import { notFound } from "../../lib/errors.ts";
import { escapeRegex, iso } from "../../lib/mongo.ts";
import { type Paged, paged, pageWindow } from "../../lib/pagination.ts";
import { addDays, istDate, istTime } from "../../lib/time.ts";
import { productImage, singleImage } from "../media/media.service.ts";
import { getSettings } from "../settings/settings.service.ts";
import {
  Banner,
  type BannerDoc,
  Category,
  type CategoryDoc,
  Pincode,
  Product,
  type ProductDoc,
  Slot,
  type SlotDoc,
} from "./catalog.models.ts";

// ── What the client receives ─────────────────────────────────────────────────────────────────

export const toCategory = (c: CategoryDoc): CategoryDto => ({
  id: String(c._id),
  name: c.name,
  slug: c.slug,
  image: c.imageId ? singleImage(c.imageId) : null,
  sortOrder: c.sortOrder,
  isActive: c.isActive,
});

/** A product as customers see it: only its active variants. */
export const toProduct = (p: ProductDoc): ProductDto => ({
  id: String(p._id),
  name: p.name,
  slug: p.slug,
  description: p.description,
  categoryId: String(p.categoryId),
  images: p.imageIds.map(productImage),
  variants: p.variants
    .filter((v) => v.isActive)
    .map((v) => ({
      id: String(v._id),
      label: v.label,
      mrp: v.mrp,
      price: v.price,
      stock: v.stock,
      isActive: v.isActive,
    })),
});

export const toAdminProduct = (p: ProductDoc): AdminProduct => ({
  ...toProduct(p),
  variants: p.variants.map((v) => ({
    id: String(v._id),
    label: v.label,
    mrp: v.mrp,
    price: v.price,
    stock: v.stock,
    isActive: v.isActive,
  })),
  pincodes: p.pincodes,
  isActive: p.isActive,
  createdAt: iso(p.createdAt),
  updatedAt: iso(p.updatedAt),
});

export const toBanner = (b: BannerDoc): BannerDto => ({
  id: String(b._id),
  image: { mobile: singleImage(b.mobileImageId), desktop: singleImage(b.desktopImageId) },
  ...(b.title && { title: b.title }),
  link: { type: b.link.type, ...(b.link.value && { value: b.link.value }) },
  sortOrder: b.sortOrder,
  isActive: b.isActive,
  ...(b.startsAt && { startsAt: iso(b.startsAt) }),
  ...(b.endsAt && { endsAt: iso(b.endsAt) }),
});

export const toSlot = (s: SlotDoc): SlotDto => ({
  id: String(s._id),
  label: s.label,
  startTime: s.startTime,
  isActive: s.isActive,
});

// ── Pincodes ─────────────────────────────────────────────────────────────────────────────────

export async function isServed(code: string): Promise<boolean> {
  return Boolean(await Pincode.exists({ code, isActive: true }));
}

/** Every area the shop delivers to, by name. */
export async function servedAreas(): Promise<ServedAreaList> {
  const pincodes = await Pincode.find({ isActive: true }, { code: 1, area: 1, pin: 1 })
    .sort({ area: 1, code: 1 })
    .lean();
  return {
    items: pincodes.map((p) => ({
      code: p.code,
      area: p.area,
      pin: p.pin ? { lat: p.pin.lat, lng: p.pin.lng } : null,
    })),
  };
}

export async function checkPincode(code: string): Promise<PincodeCheck> {
  const pincode = await Pincode.findOne({ code, isActive: true }).lean();
  return pincode ? { code, serviceable: true, area: pincode.area } : { code, serviceable: false };
}

/**
 * Which products a customer may see: those of their pincode, or with no pincode (or one the
 * shop doesn't deliver to), every product sold in at least one active pincode.
 */
async function visibleIn(pincode: string | undefined): Promise<QueryFilter<ProductDoc>> {
  const base = { isActive: true, "variants.isActive": true };
  if (pincode && (await isServed(pincode))) return { ...base, pincodes: pincode };
  const active = await Pincode.find({ isActive: true }, { code: 1 }).lean();
  return { ...base, pincodes: { $in: active.map((p) => p.code) } };
}

// ── Public catalog ───────────────────────────────────────────────────────────────────────────

export async function listCategories(): Promise<CategoryDoc[]> {
  return Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean();
}

export async function listProducts(query: {
  page: number;
  pincode?: string | undefined;
  category?: string | undefined;
  q?: string | undefined;
}): Promise<Paged<ProductDoc>> {
  const filter = await visibleIn(query.pincode);

  if (query.category) {
    const category = await Category.findOne({ slug: query.category, isActive: true }).lean();
    if (!category) return paged([], query.page, 0);
    filter.categoryId = category._id;
  }
  if (query.q) filter.name = { $regex: escapeRegex(query.q), $options: "i" };

  const { skip, limit } = pageWindow(query.page);
  const [items, total] = await Promise.all([
    Product.find(filter)
      .collation({ locale: "en" })
      .sort({ name: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);
  return paged(items, query.page, total);
}

export async function getProduct(slug: string, pincode: string | undefined): Promise<ProductDoc> {
  const product = await Product.findOne({ ...(await visibleIn(pincode)), slug }).lean();
  if (!product) throw notFound("Product");
  return product;
}

/** Active banners whose dates (if any) include now, in their order. */
export async function listBanners(): Promise<BannerDoc[]> {
  const now = new Date();
  return Banner.find({
    isActive: true,
    $and: [
      { $or: [{ startsAt: { $exists: false } }, { startsAt: null }, { startsAt: { $lte: now } }] },
      { $or: [{ endsAt: { $exists: false } }, { endsAt: null }, { endsAt: { $gt: now } }] },
    ],
  })
    .sort({ sortOrder: 1 })
    .lean();
}

/** Today's slots that haven't started yet, tomorrow's slots, and whether Express is on. */
export async function deliveryOptions(now: Date = new Date()): Promise<DeliveryOptions> {
  const [slots, settings] = await Promise.all([
    Slot.find({ isActive: true }).sort({ startTime: 1 }).lean(),
    getSettings(),
  ]);
  const today = istDate(now);
  const time = istTime(now);
  const pick = (list: SlotDoc[]) => list.map((s) => ({ id: String(s._id), label: s.label }));

  return {
    days: [
      { date: today, label: "Today", slots: pick(slots.filter((s) => s.startTime > time)) },
      { date: addDays(today, 1), label: "Tomorrow", slots: pick(slots) },
    ],
    express: { enabled: settings.expressEnabled, fee: settings.expressFee },
  };
}

/** Whether a slot can still be chosen for this date. */
export async function findBookableSlot(
  slotId: string,
  date: string,
  now: Date = new Date(),
): Promise<SlotDoc | null> {
  const today = istDate(now);
  if (date !== today && date !== addDays(today, 1)) return null;
  const slot = await Slot.findOne({ _id: slotId, isActive: true }).lean();
  if (!slot) return null;
  if (date === today && slot.startTime <= istTime(now)) return null;
  return slot;
}
