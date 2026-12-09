// Settings baked into the website at build time, from .env.local or the build environment.
const vars = import.meta.env;

export const env = {
  apiUrl: (vars.VITE_API_URL as string | undefined) ?? "http://localhost:4000",
};
