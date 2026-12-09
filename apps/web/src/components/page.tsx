import type { ReactNode } from "react";
import { cn } from "@/lib/utils.ts";

/** The width and padding every page uses. */
export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("mx-auto w-full max-w-6xl px-4 py-4 md:py-6", className)}>{children}</div>
  );
}
