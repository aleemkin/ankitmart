import { createApp } from "./app.ts";
import { config } from "./config.ts";
import { connectDb, disconnectDb } from "./lib/db.ts";
import { checkFirebaseKey } from "./lib/firebase.ts";
import { logger } from "./lib/logger.ts";
import { connectStorage } from "./lib/storage.ts";

try {
  await connectDb();
} catch (err) {
  logger.fatal({ err }, "Can't connect to MongoDB. In development, start it with `pnpm db:up`.");
  process.exit(1);
}

try {
  await connectStorage();
} catch (err) {
  logger.fatal({ err }, "Can't connect to MinIO. In development, start it with `pnpm db:up`.");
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

/** Lets requests in progress finish (an order being placed, a photo uploading), then exits. */
function shutdown(signal: string): void {
  logger.info({ signal }, "Shutting down");
  // Otherwise the tunnel keeps sending new requests over the connections it already has.
  server.prependListener("request", (_req, res) => res.setHeader("Connection", "close"));
  server.close(async () => {
    await disconnectDb();
    process.exit(0);
  });
  // Docker kills the process after 10 seconds, so don't wait longer than that.
  setTimeout(() => process.exit(1), 8000).unref();
}

process.once("SIGTERM", shutdown);
process.once("SIGINT", shutdown);
