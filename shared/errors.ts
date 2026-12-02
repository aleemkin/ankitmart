import { z } from "zod";

/**
 * Every error the API returns has one of these codes, so the website and app can react to the
 * code instead of parsing messages. The message is always safe and friendly to show as it is.
 */
export const ErrorCode = z.enum(["INVALID_JSON", "PAYLOAD_TOO_LARGE", "NOT_FOUND", "INTERNAL"]);
export type ErrorCode = z.infer<typeof ErrorCode>;

/** The body of every error response. */
export const ApiError = z.object({
  error: z.object({
    code: ErrorCode,
    message: z.string(),
  }),
});
export type ApiError = z.infer<typeof ApiError>;
