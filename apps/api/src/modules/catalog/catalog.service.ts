import type { Category as CategoryDto, PincodeCheck, ServedAreaList } from "#shared";
import { singleImage } from "../media/media.service.ts";
import { Category, type CategoryDoc, Pincode } from "./catalog.models.ts";

// ── What the client receives ─────────────────────────────────────────────────────────────────

export const toCategory = (c: CategoryDoc): CategoryDto => ({
  id: String(c._id),
  name: c.name,
  slug: c.slug,
  image: c.imageId ? singleImage(c.imageId) : null,
  sortOrder: c.sortOrder,
  isActive: c.isActive,
});

// ── Pincodes ─────────────────────────────────────────────────────────────────────────────────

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

// ── Public catalog ───────────────────────────────────────────────────────────────────────────

export async function listCategories(): Promise<CategoryDoc[]> {
  return Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean();
}
