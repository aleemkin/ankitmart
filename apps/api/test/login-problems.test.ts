import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import express from "express";
import request from "supertest";
import { beforeEach, describe, expect, onTestFinished, test, vi } from "vitest";

// The real firebase.ts and rate-limit.ts, on a production server, with only Google left out.
const fake = vi.hoisted(() => ({
  config: { NODE_ENV: "production", FIREBASE_PROJECT_ID: "ankitmart" } as Record<string, string>,
  verifyIdToken: vi.fn(),
  log: { warn: vi.fn(), error: vi.fn(), info: vi.fn() },
}));
vi.unmock("../src/lib/firebase.ts");
vi.mock("../src/config.ts", async (original) => ({
  ...(await original<object>()),
  config: { ...(await original<{ config: object }>()).config, ...fake.config },
  isProduction: true,
}));
vi.mock("../src/lib/logger.ts", () => ({ logger: fake.log }));
vi.mock("firebase-admin/app", () => ({
  initializeApp: (options: object) => ({ options }),
  cert: vi.fn(() => ({ getAccessToken: async () => ({}) })),
}));
vi.mock("firebase-admin/auth", () => ({ getAuth: () => ({ verifyIdToken: fake.verifyIdToken }) }));

const { config } = await import("../src/config.ts");
const { checkFirebaseKey, verifyFirebaseIdToken } = await import("../src/lib/firebase.ts");
const { adminLoginLimit, orderLimit } = await import("../src/lib/rate-limit.ts");
const { errorHandler } = await import("../src/middleware/error-handler.ts");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("a phone login that Firebase doesn't accept", () => {
  const refusedWith = async (code: string, message: string) => {
    fake.verifyIdToken.mockRejectedValueOnce(Object.assign(new Error(message), { code }));
    return verifyFirebaseIdToken("the-secret-token").catch((err: unknown) => err);
  };

  test("says it has expired only when it has", async () => {
    const expired = "Firebase ID token has expired. Get a fresh ID token from your client app";
    expect(await refusedWith("auth/id-token-expired", expired)).toMatchObject({
      status: 401,
      message: "Your login has expired. Please try again.",
    });
    for (const reason of [
      'Firebase ID token has incorrect "aud" (audience) claim. Expected "ankitmart"',
      "Decoding Firebase ID token failed.",
      "verifyIdToken() expects an ID token, but was given a custom token.",
    ]) {
      expect(await refusedWith("auth/argument-error", reason)).toMatchObject({
        status: 401,
        message: "We couldn't log you in. Please try again.",
      });
      expect(fake.log.warn).toHaveBeenLastCalledWith(
        { code: "auth/argument-error", reason },
        expect.any(String),
      );
    }
    expect(JSON.stringify(fake.log.warn.mock.calls)).not.toContain("the-secret-token");
  });

  test("is the server's fault when Google's certificates can't be fetched", async () => {
    const reason = "Error while making request: getaddrinfo ENOTFOUND www.googleapis.com";
    expect(await refusedWith("auth/argument-error", reason)).toMatchObject({
      status: 503,
      message:
        "Login isn't working right now. Please try again in a few minutes, or call the shop.",
    });
    expect(fake.log.error).toHaveBeenCalledOnce();
  });
});

test("the server doesn't start with the key file of another Firebase project", async () => {
  const folder = await mkdtemp(join(tmpdir(), "ankitmart-"));
  onTestFinished(() => rm(folder, { recursive: true }));
  const file = join(folder, "key.json");
  config.GOOGLE_APPLICATION_CREDENTIALS = file;
  await writeFile(file, JSON.stringify({ project_id: "another-project" }));
  await expect(checkFirebaseKey()).rejects.toThrow(
    "FIREBASE_PROJECT_ID is ankitmart, but the key file belongs to another-project. They must be the same project.",
  );
  await writeFile(file, JSON.stringify({ project_id: "ankitmart" }));
  await expect(checkFirebaseKey()).resolves.toBeUndefined();
});

describe("too many tries", () => {
  const server = (limit: typeof orderLimit) =>
    express()
      .get("/:status", limit, (req, res) => {
        res.sendStatus(Number(req.params.status));
      })
      .use(errorHandler);

  test("the message says how long to wait", async () => {
    const orders = server(orderLimit);
    for (let i = 0; i < 10; i++) await request(orders).get("/201");
    const refused = await request(orders).get("/201");
    expect(refused.status).toBe(429);
    expect(refused.body.error.message).toBe("Too many tries. Please wait a minute and try again.");
  });

  test("correct admin logins don't use up the tries", async () => {
    const login = server(adminLoginLimit);
    for (let i = 0; i < 12; i++) expect((await request(login).get("/200")).status).toBe(200);
    for (let i = 0; i < 10; i++) expect((await request(login).get("/401")).status).toBe(401);
    const refused = await request(login).get("/200");
    expect(refused.body.error.message).toBe(
      "Too many tries. Please wait 15 minutes and try again.",
    );
  });
});
