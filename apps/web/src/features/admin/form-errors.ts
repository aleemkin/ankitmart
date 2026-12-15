import type { z } from "zod";
import { problemOf } from "@/lib/api.ts";

export type Errors = Record<string, string>;

/** Field errors from a zod check, keyed by path such as "link.value". */
export function issuesOf(error: z.ZodError): Errors {
  const errors: Errors = {};
  for (const issue of error.issues) {
    const path = issue.path.join(".");
    errors[path] ??= issue.message;
  }
  return errors;
}

/** Field errors from the API, or the message under "form" when it isn't about one field. */
export function apiErrors(error: unknown): Errors {
  const problem = problemOf(error);
  const errors: Errors = {};
  for (const issue of problem.issues) if (issue.path) errors[issue.path] ??= issue.message;
  if (Object.keys(errors).length === 0) errors.form = problem.message;
  return errors;
}
