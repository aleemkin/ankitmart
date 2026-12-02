import { createApp } from "./app.ts";
import { config } from "./config.ts";
import { logger } from "./lib/logger.ts";

createApp().listen(config.PORT, () => {
  logger.info(`API ready on http://localhost:${config.PORT}`);
});
