import { AlertCircle, Loader2, type LucideIcon, WifiOff } from "lucide-react";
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

export function PageSpinner() {
  return (
    <div role="status" className="flex min-h-[40vh] items-center justify-center">
      <Loader2 className="size-6 animate-spin text-primary" aria-hidden />
      <span className="sr-only">Loading</span>
    </div>
  );
}

/**
 * A spinner until the query has data, or what went wrong; then `children`. Once there is data it
 * stays on screen, even if a later refresh fails (such as when the signal drops for a moment):
 * put a `<StaleNotice>` above it where acting on old data would do harm.
 */
export function QueryState({
  query,
  children,
}: {
  query: { data: unknown; error: Error | null; refetch: () => unknown };
  children?: ReactNode;
}) {
  if (query.data !== undefined) return children;
  if (query.error) return <LoadError error={query.error} onRetry={() => void query.refetch()} />;
  return <PageSpinner />;
}

/** Over data that is still shown although its last refresh failed. Goes away after a good one. */
export function StaleNotice({ query }: { query: { isRefetchError: boolean } }) {
  if (!query.isRefetchError) return null;
  return (
    <Notice tone="warning" icon={WifiOff}>
      Couldn't refresh. This may be out of date.
    </Notice>
  );
}

/** The button under a list that has more pages. */
export function ShowMore({
  query,
  label = "Show more",
}: {
  query: {
    hasNextPage: boolean;
    isFetchingNextPage: boolean;
    isFetchNextPageError: boolean;
    error: Error | null;
    fetchNextPage: () => unknown;
  };
  label?: string;
}) {
  if (!query.hasNextPage) return null;
  return (
    <div className="mt-4 grid justify-items-center gap-2">
      {query.isFetchNextPageError && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {query.error?.message}
        </p>
      )}
      <Button
        variant="outline"
        disabled={query.isFetchingNextPage}
        onClick={() => void query.fetchNextPage()}
      >
        {query.isFetchingNextPage ? "Loading…" : label}
      </Button>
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
