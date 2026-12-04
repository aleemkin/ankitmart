import type { PincodeCheck, ServedAreaList } from "#shared";
import { Pincode } from "./catalog.models.ts";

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
