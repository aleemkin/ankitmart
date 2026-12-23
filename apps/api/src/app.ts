import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { config, isProduction } from "./config.ts";
import { logger } from "./lib/logger.ts";
import { buildOpenApiDocument } from "./lib/openapi.ts";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.ts";
import { routes } from "./routes.ts";

/** Without the query: a search can hold a customer's name or phone, which must not stay in logs. */
const pathOf = (url = "") => url.split("?")[0];

export function createApp(): Express {
  const app = express();

  // Requests arrive through Cloudflare Tunnel, so trust one proxy hop for the client's IP.
  app.set("trust proxy", 1);

  app.use(
    pinoHttp({
      logger,
      autoLogging: { ignore: (req) => req.url === "/health" },
      // One short line per request instead of every header.
      serializers: {
        req: (req: { id: unknown; method: string; url: string }) => ({
          id: req.id,
          method: req.method,
          url: pathOf(req.url),
        }),
        res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
      },
      customSuccessMessage: (req, res, responseTime) =>
        `${req.method} ${pathOf(req.url)} → ${res.statusCode} (${Math.round(responseTime)} ms)`,
      customErrorMessage: (req, res) => `${req.method} ${pathOf(req.url)} → ${res.statusCode}`,
      customLogLevel: (_req, res, err) => {
        if (err || res.statusCode >= 500) return "error";
        return res.statusCode >= 400 ? "warn" : "info";
      },
    }),
  );
  // "same-site" lets the website on ankitmart.in show images served from api.ankitmart.in.
  app.use(helmet({ crossOriginResourcePolicy: { policy: "same-site" } }));
  app.use(cors({ origin: config.CORS_ORIGINS, credentials: true }));
  app.use(express.json({ limit: "100kb" }));
  // Only the website's refresh-token cookie is read; nothing else depends on cookies.
  app.use(cookieParser());

  app.use(routes);

  if (!isProduction) {
    app.get("/openapi.json", (_req, res) => {
      res.json(buildOpenApiDocument());
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
