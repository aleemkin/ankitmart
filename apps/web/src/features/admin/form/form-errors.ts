import { useEffect, useState } from "react";
import { toast } from "sonner";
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

/** The errors of a small form. `clear` takes a field's message away once that field is changed. */
export function useErrors() {
  const [errors, setErrors] = useState<Errors>({});
  const clear = (...fields: string[]) =>
    setErrors((now) => ({ ...now, ...Object.fromEntries(fields.map((field) => [field, ""])) }));
  return { errors, setErrors, clear };
}

/**
 * For long forms, where the Save button is far below the fields: says that nothing was saved, and
 * brings the first marked field into view. Call it together with setting the errors. An error that
 * isn't on an input, such as the one about photos, is marked with `data-error`.
 */
export function useShowErrors() {
  const [refusals, setRefusals] = useState(0);
  // After the render that marks the fields.
  useEffect(() => {
    if (refusals > 0)
      document
        .querySelector("[aria-invalid=true], [data-error]")
        ?.scrollIntoView({ block: "center" });
  }, [refusals]);
  return () => {
    toast.error("Not saved. Please check the fields marked in red.");
    setRefusals((n) => n + 1);
  };
}
