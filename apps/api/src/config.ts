import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const DEV_JWT_SECRET = "dev-only-secret-change-me-in-production-0123456789";

const Env = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().default(4000),
    MONGO_URL: z.string().default("mongodb://localhost:27017/ankitmart?directConnection=true"),
    LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),
    CORS_ORIGINS: z
      .string()
      .default("http://localhost:5173")
      .transform((value) => value.split(",").map((origin) => origin.trim())),
    /** The API's public address, used to build image URLs. */
    PUBLIC_API_URL: z.url().default("http://localhost:4000"),
    /**
     * Uploaded images are stored here. By default apps/api/data, whichever folder a command runs
     * from (the seed runs from seed/).
     */
    DATA_DIR: z.string().default(fileURLToPath(new URL("../data", import.meta.url))),
    /** Signs access tokens. At least 32 random characters in production. */
    JWT_SECRET: z.string().min(32).default(DEV_JWT_SECRET),
    /** The Firebase project, for phone login and push notifications. */
    FIREBASE_PROJECT_ID: z.string().optional(),
  })
  .refine((env) => env.NODE_ENV !== "production" || env.JWT_SECRET !== DEV_JWT_SECRET, {
    message: "Set JWT_SECRET in production",
    path: ["JWT_SECRET"],
  });

type Config = z.infer<typeof Env>;

function loadConfig(): Config {
  const result = Env.safeParse(process.env);
  if (!result.success) {
    console.error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
    process.exit(1);
  }
  const env = result.data;
  // Development without a Firebase project: phone login uses the Auth emulator (`pnpm emulators`),
  // so it works with no setup and sends no real SMS.
  if (env.NODE_ENV === "development" && !env.FIREBASE_PROJECT_ID) {
    env.FIREBASE_PROJECT_ID = "demo-ankitmart";
    process.env.FIREBASE_AUTH_EMULATOR_HOST ??= "localhost:9099";
  }
  return env;
}

/** Settings read from environment variables once, at startup. */
export const config = loadConfig();
export const isProduction = config.NODE_ENV === "production";

/** Public images, served at /media. */
export const mediaDir = path.resolve(config.DATA_DIR, "media");
