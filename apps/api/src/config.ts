import { z } from "zod";

const DEV_JWT_SECRET = "dev-only-secret-change-me-in-production-0123456789";
const DEV_MINIO_PASSWORD = "ankitmart-dev";

const Env = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGO_URL: z.string().default("mongodb://localhost:27017/ankitmart?directConnection=true"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),
  /** The websites that may call the API from a browser, separated by commas. */
  CORS_ORIGINS: z
    .string()
    .default("http://localhost:5173")
    .transform((value) => value.split(",").map((origin) => origin.trim())),
  /** The API's public address, used to build image URLs. */
  PUBLIC_API_URL: z.url().default("http://localhost:4000"),
  /** MinIO, where uploaded images are stored. Only the API talks to it. */
  MINIO_URL: z.url().default("http://localhost:9000"),
  MINIO_USER: z.string().default("ankitmart"),
  MINIO_PASSWORD: z.string().min(8).default(DEV_MINIO_PASSWORD),
  MINIO_BUCKET: z.string().default("ankitmart"),
  /** Signs access tokens. At least 32 random characters in production. */
  JWT_SECRET: z.string().min(32).default(DEV_JWT_SECRET),
  /** The Firebase project, for phone login and push notifications. */
  FIREBASE_PROJECT_ID: z.string().optional(),
  /** The Firebase service account key file. */
  GOOGLE_APPLICATION_CREDENTIALS: z.string().optional(),
});

/** The defaults above are for development. In production each of these must be set on purpose. */
const REQUIRED_IN_PRODUCTION = [
  "MONGO_URL",
  "CORS_ORIGINS",
  "PUBLIC_API_URL",
  "MINIO_URL",
  "MINIO_PASSWORD",
  "JWT_SECRET",
  "FIREBASE_PROJECT_ID",
  "GOOGLE_APPLICATION_CREDENTIALS",
] as const;

/** Defaults that are public in the repo, so production refuses them even when set on purpose. */
const DEV_SECRETS = [DEV_JWT_SECRET, DEV_MINIO_PASSWORD];

type Config = z.infer<typeof Env>;

/** An address exactly as browsers send it in Origin, such as https://ankitmart.in. */
function isPublicOrigin(address: string): boolean {
  const url = URL.parse(address);
  return url?.origin === address && url.hostname.includes(".");
}

/** Checks the environment variables. Throws an error that names every missing or wrong one. */
export function readConfig(vars: Record<string, string | undefined>): Config {
  if (vars.NODE_ENV === "production") {
    const missing = REQUIRED_IN_PRODUCTION.filter((name) => {
      const value = vars[name];
      return !value || DEV_SECRETS.includes(value);
    });
    if (missing.length) throw new Error(`Set these in production: ${missing.join(", ")}`);
  }
  const result = Env.safeParse(vars);
  if (!result.success) throw new Error(z.prettifyError(result.error));
  if (vars.NODE_ENV === "production") {
    // With a wrong address the API starts, but browsers can't call it from the website.
    const { CORS_ORIGINS, PUBLIC_API_URL } = result.data;
    const wrong = [...CORS_ORIGINS, PUBLIC_API_URL].filter((address) => !isPublicOrigin(address));
    if (wrong.length) {
      throw new Error(
        "DOMAIN and API_DOMAIN in .env must be only the name, such as ankitmart.in, in small " +
          `letters, without https:// and without a slash. This can't be used: ${wrong.join(", ")}`,
      );
    }
  }
  return result.data;
}

function loadConfig(): Config {
  try {
    const env = readConfig(process.env);
    // Development without a Firebase project: phone login uses the Auth emulator (`pnpm emulators`),
    // so it works with no setup and sends no real SMS.
    if (env.NODE_ENV === "development" && !env.FIREBASE_PROJECT_ID) {
      env.FIREBASE_PROJECT_ID = "demo-ankitmart";
      process.env.FIREBASE_AUTH_EMULATOR_HOST ??= "localhost:9099";
    }
    return env;
  } catch (err) {
    console.error(`Invalid environment variables.\n${(err as Error).message}`);
    process.exit(1);
  }
}

/** Settings read from environment variables once, at startup. */
export const config = loadConfig();
export const isProduction = config.NODE_ENV === "production";
