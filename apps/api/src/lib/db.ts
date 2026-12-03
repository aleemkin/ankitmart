import mongoose from "mongoose";
import { config } from "../config.ts";

mongoose.set("strictQuery", true);

export async function connectDb(url: string = config.MONGO_URL): Promise<void> {
  await mongoose.connect(url, { serverSelectionTimeoutMS: 5000 });
}

export async function disconnectDb(): Promise<void> {
  await mongoose.disconnect();
}

export function isDbConnected(): boolean {
  return mongoose.connection.readyState === mongoose.ConnectionStates.connected;
}
