import type { ErrorCode, FieldIssue } from "#shared";

/**
 * An error that is safe to show to the client. Throw it anywhere in a request and the error
 * handler turns it into the standard `{ error: { code, message } }` response.
 */
export class AppError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly issues: FieldIssue[] | undefined;

  constructor(status: number, code: ErrorCode, message: string, issues?: FieldIssue[]) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.issues = issues;
  }
}

export const badRequest = (message: string) => new AppError(400, "BAD_REQUEST", message);
export const unauthorized = (message = "Please log in again") =>
  new AppError(401, "UNAUTHORIZED", message);
export const notFound = (what = "Page") => new AppError(404, "NOT_FOUND", `${what} not found`);
export const conflict = (message: string) => new AppError(409, "CONFLICT", message);
/** A business rule refused the request. The message is shown to the customer or admin as is. */
export const refused = (code: ErrorCode, message: string) => new AppError(409, code, message);
/** One form field is wrong, so the message shows next to it. */
export const invalidField = (path: string, message: string) =>
  new AppError(400, "VALIDATION_FAILED", message, [{ path, message }]);
