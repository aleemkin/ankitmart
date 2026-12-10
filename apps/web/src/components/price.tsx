import { formatPaise } from "#shared";
import { cn } from "@/lib/utils.ts";

/** A price, with the MRP struck through when it's higher. `stacked` puts the MRP underneath. */
export function Price({
  price,
  mrp,
  className,
  size = "md",
  stacked,
}: {
  price: number;
  mrp?: number;
  className?: string;
  size?: "sm" | "md" | "lg";
  stacked?: boolean;
}) {
  const showMrp = mrp !== undefined && mrp > price;
  return (
    <span
      className={cn(
        "tabular inline-flex gap-x-1.5",
        stacked ? "flex-col" : "flex-wrap items-baseline",
        className,
      )}
    >
      <span
        className={cn(
          "font-extrabold text-foreground",
          size === "sm" && "text-sm",
          size === "md" && "text-base leading-5",
          size === "lg" && "text-3xl leading-tight",
        )}
      >
        {formatPaise(price)}
      </span>
      {showMrp && (
        <span
          className={cn(
            "font-normal text-muted-foreground line-through",
            size === "lg" ? "text-base" : "text-xs",
          )}
        >
          <span className="sr-only">MRP </span>
          {formatPaise(mrp)}
        </span>
      )}
    </span>
  );
}
