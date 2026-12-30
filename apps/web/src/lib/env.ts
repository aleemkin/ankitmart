// Settings baked into the website at build time, from the .env files or the build environment.
const vars = import.meta.env;

export const env = {
  apiUrl: (vars.VITE_API_URL as string | undefined) ?? "http://localhost:4000",
  /** The Firebase project for phone login. Not secret: every visitor's browser gets it. */
  firebase: {
    apiKey: (vars.VITE_FIREBASE_API_KEY as string | undefined) ?? "",
    authDomain: (vars.VITE_FIREBASE_AUTH_DOMAIN as string | undefined) ?? "",
    projectId: (vars.VITE_FIREBASE_PROJECT_ID as string | undefined) ?? "",
    appId: (vars.VITE_FIREBASE_APP_ID as string | undefined) ?? "",
  },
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
