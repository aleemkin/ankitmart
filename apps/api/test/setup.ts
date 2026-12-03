import mongoose from "mongoose";
import { afterAll, beforeAll } from "vitest";

// Tests run against the real MongoDB from docker-compose, the same server as production.
// Each test worker gets its own throwaway database, so test files can run in parallel.
const server = process.env.TEST_MONGO_URL ?? "mongodb://localhost:27017";
const dbName = `ankitmart_test_${process.env.VITEST_POOL_ID ?? "0"}`;

beforeAll(async () => {
  try {
    await mongoose.connect(`${server}/${dbName}?directConnection=true`, {
      serverSelectionTimeoutMS: 2000,
    });
  } catch {
    throw new Error("The API tests need MongoDB. Start it with `pnpm db:up`.");
  }
  await mongoose.connection.dropDatabase();
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});
