import type { Variant } from "#shared";
import { Price } from "@/components/price.tsx";
import { discountPercent } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";

/** The product page's sizes, each with its price. */
export function SizePicker({
  variants,
  value,
  onChange,
}: {
  variants: Variant[];
  value: string | undefined;
  onChange: (id: string) => void;
}) {
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-sm font-semibold">Choose a size</legend>
      <div className="flex flex-wrap gap-2">
        {variants.map((v) => (
          <button
            key={v.id}
            type="button"
            aria-pressed={v.id === value}
            onClick={() => onChange(v.id)}
            className={cn(
              "relative min-h-14 min-w-24 rounded-[10px] border px-3.5 py-2 text-left transition-colors focus-ring",
              v.id === value
                ? "border-add bg-add-soft"
                : "border-hairline bg-card hover:border-add/50",
            )}
          >
            <span className="block text-sm font-semibold">{v.label}</span>
            <span className="tabular block text-xs text-muted-foreground">
              {v.stock === 0 ? "Out of stock" : <Price price={v.price} size="sm" />}
            </span>
            {discountPercent(v.price, v.mrp) > 0 && v.stock > 0 && (
              <span className="absolute -top-2 right-2 rounded-[4px] bg-tag px-1 text-[10px] leading-4 font-extrabold text-white">
                {discountPercent(v.price, v.mrp)}% OFF
              </span>
            )}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
