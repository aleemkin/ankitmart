import { pino } from "pino";
import { config } from "../config.ts";

export const logger = pino({
  level: config.NODE_ENV === "test" ? "silent" : config.LOG_LEVEL,
  // Never write tokens or cookies to the logs.
  redact: ["req.headers.authorization", "req.headers.cookie", 'res.headers["set-cookie"]'],
  ...(config.NODE_ENV === "development" && {
    transport: {
      target: "pino-pretty",
      // Development: one readable line per request. Production logs keep every field as JSON.
      options: { translateTime: "SYS:HH:MM:ss", ignore: "pid,hostname,req,res,responseTime" },
    },
  }),
});
