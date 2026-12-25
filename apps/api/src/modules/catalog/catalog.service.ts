import type { ClientSession, QueryFilter, Types } from "mongoose";
import {
  type AdminProduct,
  type Banner as BannerDto,
  type Category as CategoryDto,
  type DeliveryOptions,
  distanceKm,
  type LatLng,
  NEAR_KM,
  type PincodeCheck,
  type Product as ProductDto,
  type ProductQuery,
  type ServedAreaList,
  type Slot as SlotDto,
  type Variant,
} from "#shared";
import { notFound } from "../../lib/errors.ts";
import { escapeRegex, iso } from "../../lib/mongo.ts";
import { findPage, type Paged } from "../../lib/pagination.ts";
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
  type VariantDoc,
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

const toVariant = ({ _id, label, mrp, price, stock, isActive }: VariantDoc): Variant => ({
  id: String(_id),
  label,
  mrp,
  price,
  stock,
  isActive,
});

/** A product as customers see it: only its active variants. */
export const toProduct = (p: ProductDoc): ProductDto => ({
  id: String(p._id),
  name: p.name,
  slug: p.slug,
  description: p.description,
  categoryId: String(p.categoryId),
  images: p.imageIds.map(productImage),
  variants: p.variants.filter((v) => v.isActive).map(toVariant),
});

export const toAdminProduct = (p: ProductDoc): AdminProduct => ({
  ...toProduct(p),
  variants: p.variants.map(toVariant),
  pincodes: p.pincodes,
  isActive: p.isActive,
  createdAt: iso(p.createdAt),
  updatedAt: iso(p.updatedAt),
});

export const toBanner = (b: BannerDoc): BannerDto => ({
  id: String(b._id),
  image: singleImage(b.imageId),
  sortOrder: b.sortOrder,
  isActive: b.isActive,
  startsAt: b.startsAt && iso(b.startsAt),
  endsAt: b.endsAt && iso(b.endsAt),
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

/**
 * How far a map pin is from its pincode's area, such as "23 km from Colaba (400005)", when that is
 * too far for both to be right. Null when they agree, or the area has no pin to compare with.
 */
export async function pinTooFar(code: string, pin: LatLng): Promise<string | null> {
  const area = await Pincode.findOne({ code }).lean();
  if (!area?.pin) return null;
  const km = distanceKm(pin, area.pin);
  return km > NEAR_KM ? `${Math.round(km)} km from ${area.area} (${code})` : null;
}

/** Every area the shop delivers to, by name. */
export async function servedAreas(): Promise<ServedAreaList> {
  const items = await Pincode.find({ isActive: true }).sort({ area: 1, code: 1 }).lean();
  return { items: items.map((p) => ({ ...p, pin: p.pin ?? null })) };
}

export async function checkPincode(code: string): Promise<PincodeCheck> {
  const pincode = await Pincode.findOne({ code, isActive: true }).lean();
  return pincode ? { code, serviceable: true, area: pincode.area } : { code, serviceable: false };
}

/** The switched-off categories. Their products aren't sold, so no product has to be updated. */
export const hiddenCategories = (session: ClientSession | null = null): Promise<Types.ObjectId[]> =>
  Category.distinct("_id", { isActive: false }).session(session).exec();

/**
 * Which products a customer may see: those sold in their pincode, or without one, in any
 * pincode. A switched-off pincode or category has no products.
 */
async function visibleIn(pincode: string | undefined): Promise<QueryFilter<ProductDoc>> {
  const [active, hidden] = await Promise.all([
    Pincode.distinct("code", { isActive: true, ...(pincode && { code: pincode }) }),
    hiddenCategories(),
  ]);
  return {
    isActive: true,
    "variants.isActive": true,
    pincodes: { $in: active },
    categoryId: { $nin: hidden },
  };
}

/**
 * Products from A to Z, whether their names start with a capital letter or not. The id settles
 * equal names, so that no product is on two pages or on none.
 */
export const productsByName = (filter: QueryFilter<ProductDoc>) =>
  Product.find(filter).collation({ locale: "en" }).sort({ name: 1, _id: 1 });

// ── Public catalog ───────────────────────────────────────────────────────────────────────────

export async function listCategories(): Promise<CategoryDoc[]> {
  return Category.find({ isActive: true }).sort(CATEGORY_ORDER).lean();
}

export async function listProducts(query: ProductQuery): Promise<Paged<ProductDoc>> {
  const filter = await visibleIn(query.pincode);

  if (query.category) {
    const category = await Category.findOne({ slug: query.category, isActive: true }).lean();
    if (!category) return { items: [], page: query.page, total: 0, hasMore: false };
    filter.categoryId = category._id;
  }
  if (query.q) filter.name = { $regex: escapeRegex(query.q), $options: "i" };

  return findPage(productsByName(filter), query.page);
}

export async function getProduct(slug: string, pincode: string | undefined): Promise<ProductDoc> {
  const product = await Product.findOne({ ...(await visibleIn(pincode)), slug }).lean();
  if (!product) throw notFound("Product");
  return product;
}

/** The order of the banners; those saved with the same position keep the order they were added in. */
export const BANNER_ORDER = { sortOrder: 1, _id: 1 } as const;
export const CATEGORY_ORDER = { sortOrder: 1, name: 1 } as const;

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
    .sort(BANNER_ORDER)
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
