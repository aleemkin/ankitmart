import { describe, expect, test } from "vitest";
import { readConfig } from "../src/config.ts";

const production = {
  NODE_ENV: "production",
  MONGO_URL: "mongodb://mongo:27017/ankitmart",
  CORS_ORIGINS: "https://ankitmart.in",
  PUBLIC_API_URL: "https://api.ankitmart.in",
  MINIO_URL: "http://minio:9000",
  MINIO_PASSWORD: "a-long-minio-password",
  JWT_SECRET: "x".repeat(32),
  FIREBASE_PROJECT_ID: "ankitmart",
  GOOGLE_APPLICATION_CREDENTIALS: "/run/secrets/firebase",
};

describe("environment variables", () => {
  test("development needs none", () => {
    expect(readConfig({}).CORS_ORIGINS).toEqual(["http://localhost:5173"]);
  });

  test("production refuses to start with a development default", () => {
    expect(readConfig(production).PUBLIC_API_URL).toBe("https://api.ankitmart.in");
    expect(() => readConfig({ NODE_ENV: "production" })).toThrow(
      /MONGO_URL, CORS_ORIGINS, PUBLIC_API_URL, MINIO_URL, MINIO_PASSWORD, JWT_SECRET, FIREBASE_PROJECT_ID/,
    );
    // An empty line in the .env file counts as missing.
    expect(() => readConfig({ ...production, CORS_ORIGINS: "" })).toThrow(/CORS_ORIGINS/);
  });

  test("a short secret, or the one from the repo, is refused", () => {
    expect(() => readConfig({ ...production, JWT_SECRET: "short" })).toThrow(/JWT_SECRET/);
    const development = readConfig({}).JWT_SECRET;
    expect(() => readConfig({ ...production, JWT_SECRET: development })).toThrow(/JWT_SECRET/);
    const minio = readConfig({}).MINIO_PASSWORD;
    expect(() => readConfig({ ...production, MINIO_PASSWORD: minio })).toThrow(/MINIO_PASSWORD/);
  });
});
