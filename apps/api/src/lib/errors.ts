import type { ErrorCode } from "#shared";

/**
 * An error that is safe to show to the client. Throw it anywhere in a request and the error
 * handler turns it into the standard `{ error: { code, message } }` response.
 */
export class AppError extends Error {
  readonly status: number;
  readonly code: ErrorCode;

  constructor(status: number, code: ErrorCode, message: string) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
  }
}

export const notFound = () => new AppError(404, "NOT_FOUND", "Page not found");
