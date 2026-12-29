import type { ErrorRequestHandler, RequestHandler } from "express";
import type { ApiError } from "#shared";
import { AppError, notFound } from "../lib/errors.ts";
import { logger } from "../lib/logger.ts";

export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(notFound());
};

/** Turns every error into the standard `{ error: { code, message } }` response. */
export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  let appError = toAppError(err);
  if (!appError) {
    // A bug or an outage: log the details, but don't show them to the client.
    (req.log ?? logger).error({ err }, "Unhandled error");
    appError = new AppError(500, "INTERNAL", "Something went wrong. Please try again.");
  }

  const body: ApiError = {
    error: {
      code: appError.code,
      message: appError.message,
      ...(appError.issues && { issues: appError.issues }),
    },
  };
  res.status(appError.status).json(body);
};

function toAppError(err: unknown): AppError | undefined {
  if (err instanceof AppError) return err;
  if (typeof err !== "object" || err === null) return undefined;

  // Errors from express.json()
  if ("type" in err && err.type === "entity.parse.failed") {
    return new AppError(400, "INVALID_JSON", "The request body isn't valid JSON");
  }
  if ("type" in err && err.type === "entity.too.large") {
    return new AppError(413, "PAYLOAD_TOO_LARGE", "The request is too large");
  }

  // Express couldn't read the request, such as a broken URL or an unknown charset. `expose` is
  // only true for errors that are the client's fault.
  if (err instanceof URIError || ("expose" in err && err.expose === true)) {
    return new AppError(400, "BAD_REQUEST", "This request isn't valid");
  }

  // Errors from multer (image uploads)
  if ("name" in err && err.name === "MulterError" && "code" in err) {
    return err.code === "LIMIT_FILE_SIZE"
      ? new AppError(
          413,
          "PAYLOAD_TOO_LARGE",
          "The image is over 10 MB. Please choose a smaller one.",
        )
      : new AppError(400, "BAD_REQUEST", "Please upload one image");
  }

  // A unique index refused a duplicate. Services should catch the cases they expect and give a
  // clearer message; this is the safety net.
  if ("code" in err && err.code === 11000) {
    return new AppError(409, "CONFLICT", "This already exists");
  }

  return undefined;
}
