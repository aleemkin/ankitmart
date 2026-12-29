import { ChevronRight } from "lucide-react";
import { Link } from "react-router";
import { formatPaise, type Product, type Variant } from "#shared";
import { ProductImage } from "@/components/product-image.tsx";
import { plural } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";
import { AddToCart } from "../AddToCart.tsx";

/**
 * While the main Add button is out of sight (scrolled past, or below the fold on a phone), a small card with the photo, name, price and the
 * same Add control floats in, so adding never needs scrolling back up. On phones it also links the
 * cart, whose icon has scrolled away with the header.
 */
export function FloatingAdd({
  show,
  product,
  variant,
  image,
  inCart,
}: {
  show: boolean;
  product: Product;
  variant: Variant;
  image: string | undefined;
  /** How many items are in the cart. */
  inCart: number;
}) {
  return (
    <div
      aria-hidden={!show}
      inert={!show}
      className={cn(
        "fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-20 mx-auto grid max-w-xl gap-2.5 rounded-[12px] border border-hairline bg-white p-2.5 shadow-[0_12px_32px_-12px_rgba(16,20,24,0.35)] transition-[opacity,translate] duration-200 md:bottom-6",
        show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0",
      )}
    >
      <div className="flex items-center gap-3">
        <ProductImage src={image} alt="" className="size-12 shrink-0 rounded-[8px] bg-white" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink">{product.name}</p>
          <p className="tabular flex items-baseline gap-1.5 text-xs text-ink-2">
            <span className="rounded-[4px] bg-add px-1.5 py-0.5 text-[0.8125rem] font-extrabold text-white">
              {formatPaise(variant.price)}
            </span>
            {variant.mrp > variant.price && (
              <span className="line-through">{formatPaise(variant.mrp)}</span>
            )}
            <span className="truncate">{variant.label}</span>
          </p>
        </div>
        <AddToCart product={product} variant={variant} className="w-28 shrink-0" />
      </div>
      {inCart > 0 && (
        <Link
          to="/cart"
          className="flex h-11 items-center justify-center gap-0.5 rounded-[8px] bg-add-soft text-sm font-bold text-add focus-ring md:hidden"
        >
          View cart · {plural(inCart, "item")}
          <ChevronRight className="size-4" aria-hidden />
        </Link>
      )}
    </div>
  );
}
