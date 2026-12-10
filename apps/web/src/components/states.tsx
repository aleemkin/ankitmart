import { AlertCircle, Loader2, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button.tsx";
import { cn } from "@/lib/utils.ts";

/** What to show when a list is empty: what it means and what to do next. */
export function EmptyState({
  icon: Icon,
  title,
  children,
  action,
  className,
  pageTitle = false,
}: {
  icon: LucideIcon;
  title: string;
  /** When it fills the whole page, its title is the page's main heading. */
  pageTitle?: boolean;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-12 text-center", className)}>
      <div className="mb-4 rounded-full bg-secondary p-4 text-secondary-foreground">
        <Icon className="size-7" aria-hidden />
      </div>
      {pageTitle ? (
        <h1 className="text-lg font-semibold">{title}</h1>
      ) : (
        <h2 className="text-lg font-semibold">{title}</h2>
      )}
      {children && <p className="mt-1 max-w-sm text-muted-foreground">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** A request failed: says why and offers to try again. */
export function LoadError({ error, onRetry }: { error: Error | null; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center px-6 py-12 text-center">
      <AlertCircle className="mb-3 size-8 text-destructive" aria-hidden />
      <p className="max-w-sm font-medium">{error?.message ?? "Something went wrong."}</p>
      {onRetry && (
        <Button variant="outline" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

function Spinner({ className, label = "Loading" }: { className?: string; label?: string }) {
  return (
    <span role="status" className={cn("inline-flex items-center justify-center", className)}>
      <Loader2 className="size-6 animate-spin text-primary" aria-hidden />
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function PageSpinner() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <Spinner />
    </div>
  );
}

/** A notice in a coloured box: information, a warning, or an error. */
export function Notice({
  tone = "info",
  icon: Icon,
  children,
  className,
}: {
  tone?: "info" | "warning" | "error" | "success";
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : undefined}
      className={cn(
        "flex gap-2.5 rounded-lg px-3 py-2.5 text-sm",
        tone === "info" && "bg-muted text-foreground",
        tone === "success" && "bg-secondary text-secondary-foreground",
        tone === "warning" && "bg-warning text-warning-foreground",
        tone === "error" && "bg-destructive/10 text-destructive",
        className,
      )}
    >
      {Icon && <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
