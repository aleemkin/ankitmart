// Settings baked into the website at build time, from .env.local or the build environment.
const vars = import.meta.env;

// Development without a Firebase project: phone login uses the Auth emulator (`pnpm emulators`),
// so it works with no setup and sends no real SMS.
const useEmulator = import.meta.env.DEV && !vars.VITE_FIREBASE_API_KEY;

export const env = {
  apiUrl: (vars.VITE_API_URL as string | undefined) ?? "http://localhost:4000",
  firebase: useEmulator
    ? {
        apiKey: "demo-key",
        authDomain: "localhost",
        projectId: "demo-ankitmart",
        appId: "demo-app",
      }
    : {
        apiKey: (vars.VITE_FIREBASE_API_KEY as string | undefined) ?? "",
        authDomain: (vars.VITE_FIREBASE_AUTH_DOMAIN as string | undefined) ?? "",
        projectId: (vars.VITE_FIREBASE_PROJECT_ID as string | undefined) ?? "",
        appId: (vars.VITE_FIREBASE_APP_ID as string | undefined) ?? "",
      },
  /** The Firebase Auth emulator, for development without real SMS. */
  authEmulator:
    (vars.VITE_FIREBASE_AUTH_EMULATOR as string | undefined) ||
    (useEmulator ? "http://localhost:9099" : undefined),
  /** Where the address map opens when the phone's location isn't available ("lat,lng"). */
  mapCenter: parseLatLng(vars.VITE_MAP_CENTER as string | undefined) ?? {
    lat: 19.076,
    lng: 72.8777,
  },
};

function parseLatLng(value: string | undefined) {
  const [lat, lng] = (value ?? "").split(",").map(Number);
  return lat !== undefined && lng !== undefined && Number.isFinite(lat) && Number.isFinite(lng)
    ? { lat, lng }
    : undefined;
}
