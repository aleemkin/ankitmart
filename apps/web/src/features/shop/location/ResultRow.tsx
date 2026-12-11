import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils.ts";

/** One place in the results, on one compact line: a grey pin, the name in bold, its detail in grey. */
export function ResultRow({
  icon: Icon,
  title,
  detail,
  current = false,
  disabled,
  onClick,
}: {
  icon: LucideIcon;
  title: string;
  detail: string;
  current?: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2.5 px-3 py-2 text-left transition-colors hover:bg-[#f8f8f8]",
        "focus-visible:bg-[#f8f8f8] focus-visible:outline-none disabled:opacity-60",
      )}
    >
      <Icon className="size-3.5 shrink-0 text-ink-3" aria-hidden />
      <span className="flex min-w-0 items-baseline gap-2">
        <span className="shrink-0 text-[0.8125rem] font-semibold text-ink">{title}</span>
        <span className="truncate text-xs text-ink-2">{detail}</span>
      </span>
      {current && (
        <span className="ml-auto shrink-0 rounded-[4px] bg-add-soft px-1.5 py-0.5 text-[0.6875rem] font-semibold text-add">
          Current
        </span>
      )}
    </button>
  );
}

/** The white box the areas and saved addresses sit in, one row per place. */
export const LIST = "divide-y divide-hairline overflow-hidden border border-hairline bg-white";
