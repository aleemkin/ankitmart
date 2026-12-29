import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/button.tsx";
import { cn } from "@/lib/utils.ts";

/** The width and padding every page uses. */
export function Page({
  children,
  className,
  narrow,
}: {
  children: ReactNode;
  className?: string;
  narrow?: boolean;
}) {
  return (
    <div
      className={cn(
        "mx-auto w-full px-4 py-4 md:py-6",
        narrow ? "max-w-2xl" : "max-w-6xl",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** The page's name in the browser's tabs and history. Pages without one are called "AnkitMart". */
export const TabTitle = ({ name }: { name: string }) => <title>{`${name} – AnkitMart`}</title>;

/** A page title, with a back button where it helps on phones. */
export function PageHeader({
  title,
  back,
  actions,
  subtitle,
}: {
  title: string;
  /** Where Back goes when there's no history, such as after opening a link directly. */
  back?: string;
  actions?: ReactNode;
  subtitle?: ReactNode;
}) {
  const navigate = useNavigate();
  return (
    <div className="mb-4 flex items-start gap-2">
      {back && (
        <Button
          variant="ghost"
          size="icon"
          className="-ml-2 shrink-0"
          aria-label="Back"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate(back))}
        >
          <ArrowLeft className="size-5" />
        </Button>
      )}
      <div className="min-w-0 flex-1 pt-1.5">
        <h1 className="text-xl font-semibold md:text-2xl">{title}</h1>
        {subtitle && <div className="mt-0.5 text-sm text-muted-foreground">{subtitle}</div>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

/** A white box with an optional heading, and actions on its right. */
export function Panel({
  title,
  actions,
  children,
  className,
}: {
  title?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-xl border bg-card p-4", className)}>
      {(title || actions) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          {title && <h2 className="text-base font-semibold">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}
