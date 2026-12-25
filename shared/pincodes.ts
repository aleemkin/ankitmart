import { z } from "zod";
import { LatLng, PincodeCode } from "./common.ts";

export const Pincode = z
  .object({
    code: PincodeCode,
    area: z.string(),
    isActive: z.boolean(),
    /** Roughly the middle of the area, set by the admin on a map, for "Detect my location". */
    pin: LatLng.nullable(),
  })
  .meta({ id: "Pincode" });
export type Pincode = z.infer<typeof Pincode>;

export const PincodeList = z.object({ items: z.array(Pincode) }).meta({ id: "PincodeList" });
export type PincodeList = z.infer<typeof PincodeList>;

/** How far from an area's pin a place can be and still count as in that area, in km. */
export const NEAR_KM = 6;

/** Straight-line distance on the Earth's surface (haversine). */
export function distanceKm(a: LatLng, b: LatLng): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** An area the shop delivers to, for picking a delivery location by name or pincode. */
export const ServedArea = z
  .object({ code: PincodeCode, area: z.string(), pin: LatLng.nullable() })
  .meta({ id: "ServedArea" });
export type ServedArea = z.infer<typeof ServedArea>;

export const ServedAreaList = z
  .object({ items: z.array(ServedArea) })
  .meta({ id: "ServedAreaList" });
export type ServedAreaList = z.infer<typeof ServedAreaList>;

export const PincodeCheck = z
  .object({
    code: PincodeCode,
    serviceable: z.boolean(),
    area: z.string().optional(),
  })
  .meta({ id: "PincodeCheck" });
export type PincodeCheck = z.infer<typeof PincodeCheck>;

const AreaName = z.string().trim().min(2, "Enter the area name").max(60);

export const CreatePincodeBody = z
  .object({
    code: PincodeCode,
    area: AreaName,
    /** Add the new pincode to every existing product, or to none. */
    addToAllProducts: z.boolean(),
  })
  .meta({ id: "CreatePincodeBody" });
export type CreatePincodeBody = z.infer<typeof CreatePincodeBody>;

export const UpdatePincodeBody = z
  .object({
    area: AreaName,
    isActive: z.boolean(),
    pin: LatLng.nullable(),
  })
  .partial()
  .meta({ id: "UpdatePincodeBody" });
export type UpdatePincodeBody = z.infer<typeof UpdatePincodeBody>;
