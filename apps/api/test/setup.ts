import mongoose from "mongoose";
import { afterAll, beforeAll, beforeEach, vi } from "vitest";
import { connectStorage, deleteFiles } from "../src/lib/storage.ts";

// Tests run against the real MongoDB and MinIO from docker-compose, the same as production.
// Each test worker gets its own throwaway database and bucket, so test files can run in parallel.
vi.hoisted(() => {
  // Before the imports, because the settings are read when they load.
  process.env.MINIO_BUCKET = `ankitmart-test-${process.env.VITEST_POOL_ID ?? "0"}`;
});
const server = process.env.TEST_MONGO_URL ?? "mongodb://localhost:27017";
const dbName = `ankitmart_test_${process.env.VITEST_POOL_ID ?? "0"}`;

// Firebase is never called in tests. A login token is written as "phone:+919876543210", or
// "phone:+919876543210:other-uid" for the same phone on a different Firebase account.
vi.mock("../src/lib/firebase.ts", () => ({
  verifyFirebaseIdToken: vi.fn(async (idToken: string) => {
    const [phone = "", uid] = idToken.replace(/^phone:/, "").split(":");
    return { uid: uid ?? `uid-${phone}`, phone };
  }),
  deleteFirebaseUser: vi.fn(async () => {}),
  sendPush: vi.fn(async () => []),
}));

beforeAll(async () => {
  try {
    await mongoose.connect(`${server}/${dbName}?directConnection=true`, {
      serverSelectionTimeoutMS: 2000,
    });
  } catch {
    throw new Error("The API tests need MongoDB. Start it with `pnpm db:up`.");
  }
  try {
    await connectStorage();
  } catch (cause) {
    throw new Error("The API tests need MinIO. Start it with `pnpm db:up`.", { cause });
  }
  await mongoose.connection.dropDatabase();
  // The unique indexes are part of what is being tested (double orders, reused UTRs).
  await mongoose.connection.syncIndexes();
});

// Every test starts with empty collections; the indexes stay.
beforeEach(async () => {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
});

afterAll(async () => {
  await deleteFiles("");
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});
