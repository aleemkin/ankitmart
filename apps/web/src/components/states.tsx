import { AlertCircle, Loader2, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button.tsx";
import { cn } from "@/lib/utils.ts";
import { LottieArt, type LottieName } from "./lottie-art.tsx";

/**
 * What to show when a list is empty: what it means and what to do next.
 * `art` plays an animation in place of the icon (the icon shows if it can't load).
 * `action` can hold one or two buttons: they fill the width on phones.
 */
export function EmptyState({
  icon: Icon,
  art,
  title,
  children,
  action,
  className,
  pageTitle = false,
  compact = false,
}: {
  icon: LucideIcon;
  art?: LottieName;
  /** Smaller, for a section of a page such as the address list. */
  compact?: boolean;
  title: string;
  /** When it fills the whole page, its title is the page's main heading. */
  pageTitle?: boolean;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const Heading = pageTitle ? "h1" : "h2";
  const badge = (
    <div
      className={cn(
        "relative flex items-center justify-center",
        compact ? "mb-3 size-16" : "mb-5 size-24",
      )}
    >
      <span className="absolute inset-0 rounded-full bg-secondary/60" />
      <span className="absolute inset-3 rounded-full bg-secondary" />
      <Icon
        className={cn("relative text-secondary-foreground", compact ? "size-6" : "size-9")}
        strokeWidth={1.75}
        aria-hidden
      />
    </div>
  );
  return (
    <div
      className={cn(
        "flex flex-col items-center px-6 py-10 text-center motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500",
        compact ? "py-6" : "py-10 md:py-14",
        className,
      )}
    >
      {art ? (
        <LottieArt
          name={art}
          fallback={badge}
          className={compact ? "mb-1 size-28" : "mb-2 size-44 md:size-52"}
        />
      ) : (
        badge
      )}
      <Heading
        className={cn("font-semibold text-ink", compact ? "text-lg" : "text-xl md:text-2xl")}
      >
        {title}
      </Heading>
      {children && (
        <p className="mt-2 max-w-xs text-[0.9375rem] leading-relaxed text-muted-foreground md:max-w-sm">
          {children}
        </p>
      )}
      {action && (
        <div className="mt-6 flex w-full max-w-xs flex-col gap-2.5 sm:w-auto sm:max-w-none sm:flex-row sm:justify-center [&>*]:max-sm:w-full">
          {action}
        </div>
      )}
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
