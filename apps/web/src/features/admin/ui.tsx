import type { ReactNode } from "react";
import { cn } from "@/lib/utils.ts";

/** An admin page: title, optional actions on the right, then the content. */
export function AdminPage({
  title,
  subtitle,
  actions,
  children,
  className,
}: {
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto grid w-full max-w-4xl gap-4 p-4 lg:p-6", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold lg:text-2xl">{title}</h1>
          {subtitle && <div className="text-sm text-muted-foreground">{subtitle}</div>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  );
}

/** Rupees typed by the admin ↔ paise stored by the API. */
export const toRupees = (paise: number) => (paise / 100).toString();
export const parseRupees = (text: string): number | null => {
  const value = Number(text);
  return text.trim() !== "" && Number.isFinite(value) && value >= 0
    ? Math.round(value * 100)
    : null;
};
