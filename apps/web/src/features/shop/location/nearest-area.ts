import type { LatLng, ServedArea } from "#shared";

/** How far, at most, a customer can be from an area's pin to be matched to it. */
const NEAR_KM = 6;

/** The nearest pinned area within NEAR_KM, or none. */
export function nearestArea(here: LatLng, areas: ServedArea[]): ServedArea | undefined {
  let best: { area: ServedArea; km: number } | undefined;
  for (const area of areas) {
    if (!area.pin) continue;
    const km = distanceKm(here, area.pin);
    if (km <= NEAR_KM && (!best || km < best.km)) best = { area, km };
  }
  return best?.area;
}

/** Straight-line distance on the Earth's surface (haversine). */
function distanceKm(a: LatLng, b: LatLng): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
