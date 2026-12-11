import type { ReactNode } from "react";
import { cn } from "@/lib/utils.ts";

export function Step({
  number,
  title,
  children,
}: {
  number: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={`step-${number}`} className="grid gap-3">
      <h2 id={`step-${number}`} className="flex items-center gap-2 text-base font-semibold">
        <span
          className="flex size-6 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground"
          aria-hidden
        >
          {number}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** A big, tappable radio card. */
export function Choice({
  name,
  checked,
  onSelect,
  icon,
  title,
  detail,
  trailing,
  disabled,
}: {
  name: string;
  checked: boolean;
  onSelect: () => void;
  icon?: ReactNode;
  title: ReactNode;
  detail?: ReactNode;
  trailing?: ReactNode;
  disabled?: boolean;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-xl border-2 bg-card p-3 transition-colors has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50",
        checked ? "border-primary bg-secondary/60" : "border-border hover:border-primary/40",
        disabled && "cursor-not-allowed opacity-50",
      )}
    >
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onSelect}
        disabled={disabled}
        className="sr-only"
      />
      <span
        aria-hidden
        className={cn(
          "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2",
          checked ? "border-primary" : "border-input",
        )}
      >
        {checked && <span className="size-2.5 rounded-full bg-primary" />}
      </span>
      {icon && <span className="mt-0.5 shrink-0 text-primary">{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        {detail && <span className="block text-sm text-muted-foreground">{detail}</span>}
      </span>
      {trailing && <span className="shrink-0 text-sm font-semibold">{trailing}</span>}
    </label>
  );
}
