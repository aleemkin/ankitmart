import { cloneElement, type ReactElement, useId } from "react";
import { Label } from "@/components/ui/label.tsx";
import { cn } from "@/lib/utils.ts";

/**
 * A form field: a visible label, the control, help text and the error below it. The control
 * gets its id, aria-invalid and aria-describedby, so screen readers read the error too.
 */
export function Field({
  label,
  error,
  hint,
  children,
  className,
  optional,
}: {
  label: string;
  error?: string | undefined;
  hint?: string;
  children: ReactElement<Record<string, unknown>>;
  className?: string;
  optional?: boolean;
}) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("grid gap-1.5", className)}>
      <Label htmlFor={id} className="text-sm font-semibold">
        {label}
        {optional && <span className="font-normal text-muted-foreground"> (optional)</span>}
      </Label>
      {cloneElement(children, {
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy,
      })}
      {hint && !error && (
        <p id={hintId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/** Puts the API's field errors (400 VALIDATION_FAILED) on the matching form fields. */
export function applyFieldErrors(
  issues: { path: string; message: string }[],
  setError: (name: never, error: { message: string }) => void,
): boolean {
  for (const issue of issues) {
    if (issue.path) setError(issue.path as never, { message: issue.message });
  }
  return issues.some((i) => i.path);
}
