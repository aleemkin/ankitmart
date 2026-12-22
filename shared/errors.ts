import { z } from "zod";

/**
 * Every error the API returns has one of these codes, so the website and app can react to the
 * code instead of parsing messages. The message is always safe and friendly to show as it is.
 */
export const ErrorCode = z
  .enum([
    // Requests
    "BAD_REQUEST",
    "VALIDATION_FAILED",
    "INVALID_JSON",
    "PAYLOAD_TOO_LARGE",
    "RATE_LIMITED",
    "NOT_FOUND",
    "CONFLICT",
    "INTERNAL",
    // Login
    "UNAUTHORIZED",
    "FORBIDDEN",
    "ACCOUNT_BLOCKED",
    // Ordering
    "STORE_CLOSED",
    "PINCODE_NOT_SERVED",
    "ITEM_UNAVAILABLE",
    "OUT_OF_STOCK",
    "BELOW_MIN_ORDER",
    "SLOT_UNAVAILABLE",
    "EXPRESS_UNAVAILABLE",
    "PAYMENT_METHOD_UNAVAILABLE",
    // Orders and payments that are in the wrong state for the action
    "INVALID_STATE",
    "UTR_ALREADY_USED",
    "ACCOUNT_DELETION_BLOCKED",
    // Another phone is already sharing the delivery location
    "SHARING_ELSEWHERE",
  ])
  .meta({ id: "ErrorCode" });
export type ErrorCode = z.infer<typeof ErrorCode>;

/** One problem with a request field, for showing next to the matching form input. */
export const FieldIssue = z
  .object({
    path: z.string(),
    message: z.string(),
  })
  .meta({ id: "FieldIssue" });
export type FieldIssue = z.infer<typeof FieldIssue>;

/** The body of every error response. */
export const ApiError = z
  .object({
    error: z.object({
      code: ErrorCode,
      message: z.string(),
      issues: z.array(FieldIssue).optional(),
    }),
  })
  .meta({ id: "ApiError" });
export type ApiError = z.infer<typeof ApiError>;
