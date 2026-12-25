import { distanceKm, type LatLng, NEAR_KM, type ServedArea } from "#shared";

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
