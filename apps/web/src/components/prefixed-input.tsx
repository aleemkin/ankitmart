import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input.tsx";
import { cn } from "@/lib/utils.ts";

/**
 * An input with fixed text in front, such as "+91". The id and aria props that `Field` adds go
 * to the input itself, so its label and error belong to it.
 */
export function PrefixedInput({
  prefix,
  className,
  ...props
}: ComponentProps<"input"> & { prefix: string }) {
  return (
    <div className="flex">
      <span
        aria-hidden
        className="flex h-11 items-center rounded-l-lg border border-r-0 border-input bg-muted px-3 font-semibold text-muted-foreground"
      >
        {prefix}
      </span>
      <Input className={cn("rounded-l-none", className)} {...props} />
    </div>
  );
}
