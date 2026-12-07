import mongoose from "mongoose";
import { config } from "../config.ts";

mongoose.set("strictQuery", true);

export async function connectDb(url: string = config.MONGO_URL): Promise<void> {
  await mongoose.connect(url, { serverSelectionTimeoutMS: 5000 });
  // Make sure every unique index exists before the first request. They are what stop a
  // double order, a reused UTR or a duplicate account.
  await mongoose.connection.syncIndexes();
}

export async function disconnectDb(): Promise<void> {
  await mongoose.disconnect();
}

export function isDbConnected(): boolean {
  return mongoose.connection.readyState === mongoose.ConnectionStates.connected;
}
