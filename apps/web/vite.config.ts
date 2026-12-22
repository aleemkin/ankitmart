import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

const REQUIRED = [
  "VITE_API_URL",
  "VITE_FIREBASE_API_KEY",
  "VITE_FIREBASE_AUTH_DOMAIN",
  "VITE_FIREBASE_PROJECT_ID",
  "VITE_FIREBASE_APP_ID",
  "VITE_MAP_CENTER",
];

/** The settings are baked in, so a website built without them would go live broken. Better stop. */
function checkProductionSettings(): void {
  const vars = loadEnv("production", import.meta.dirname);
  const missing = REQUIRED.filter((name) => !vars[name]);
  if (missing.length > 0)
    throw new Error(`Set ${missing.join(", ")} in apps/web/.env.production.local`);
  if (!vars.VITE_API_URL?.startsWith("https://"))
    throw new Error(
      `VITE_API_URL is ${vars.VITE_API_URL}. In production it must start with https://`,
    );
}

export default defineConfig(({ command, mode }) => {
  if (command === "build" && mode === "production") checkProductionSettings();
  return {
    plugins: [react(), tailwindcss()],
    resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
    server: { port: 5173, strictPort: true },
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            // React and the router change rarely, so browsers keep them across deploys and only
            // download the shop's own code again.
            groups: [
              {
                name: "react",
                test: /node_modules[\\/](react|react-dom|scheduler|react-router)[\\/]/,
              },
            ],
          },
        },
      },
    },
    test: { environment: "jsdom", include: ["test/**/*.test.{ts,tsx}"] },
  };
});
