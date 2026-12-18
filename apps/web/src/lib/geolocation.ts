import type { LatLng } from "#shared";

/** Where the phone is now. Fails with a message that can be shown as is. */
export function currentPosition(options: PositionOptions): Promise<LatLng> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error("This browser can't share your location."));
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude }),
      () => reject(new Error("Couldn't get your location. Allow location access and try again.")),
      { timeout: 15_000, ...options },
    );
  });
}
