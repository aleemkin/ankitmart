import { createApp } from "./app.ts";
import { config } from "./config.ts";
import { connectDb, disconnectDb } from "./lib/db.ts";
import { checkFirebaseKey } from "./lib/firebase.ts";
import { logger } from "./lib/logger.ts";

try {
  await connectDb();
} catch (err) {
  logger.fatal({ err }, "Can't connect to MongoDB. In development, start it with `pnpm db:up`.");
  process.exit(1);
}

try {
  await checkFirebaseKey();
} catch (err) {
  logger.fatal({ err }, "Can't read the Firebase key file in GOOGLE_APPLICATION_CREDENTIALS");
  process.exit(1);
}

const server = createApp().listen(config.PORT, () => {
  logger.info(`API ready on http://localhost:${config.PORT}`);
});

async function shutdown(signal: string): Promise<void> {
  logger.info({ signal }, "Shutting down");
  server.close();
  await disconnectDb();
  process.exit(0);
}

process.once("SIGTERM", () => void shutdown("SIGTERM"));
process.once("SIGINT", () => void shutdown("SIGINT"));
