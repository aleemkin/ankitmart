import type { LatLng } from "#shared";

/** `accuracy`: how far off it can be, in metres. */
export type Position = LatLng & { accuracy: number };

/** Where the phone is now. Fails with a message that can be shown as is. */
export function currentPosition(options: PositionOptions): Promise<Position> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error("This browser can't share your location."));
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        resolve({ lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy }),
      (error) =>
        reject(
          new Error(
            error.code === 1 // PERMISSION_DENIED
              ? "Location access is off. Turn it on for this website in your browser's settings."
              : "Couldn't find your location. Check that location is turned on in your phone, then try again.",
          ),
        ),
      { timeout: 15_000, ...options },
    );
  });
}
