import { ChevronDown, ShoppingBasket } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import type { Product } from "#shared";
import { formatPaise } from "#shared";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { cn } from "@/lib/utils.ts";
import { AddToCart } from "./AddToCart.tsx";

/**
 * One product, laid out like Blinkit's cards: the photo on white, the name in two lines, the
 * size in grey, then the price on the left and ADD on the right. A product on offer (price
 * below MRP) also gets the blue "17% OFF" tag and its MRP struck through, which always go
 * together because the percent comes from those two prices.
 */
export function ProductCard({ product }: { product: Product }) {
  const [variantId, setVariantId] = useState(
    () => (product.variants.find((v) => v.stock > 0) ?? product.variants[0])?.id,
  );
  const variant = product.variants.find((v) => v.id === variantId) ?? product.variants[0];
  const image = product.images[0];
  const off = variant ? discountPercent(variant.price, variant.mrp) : 0;

  return (
    <article className="relative flex h-full w-full flex-col justify-between gap-0.5 rounded-[8px] border-[0.5px] border-hairline bg-white pb-3 shadow-[2px_2px_8px_rgba(0,0,0,0.04)]">
      {off > 0 && <OfferTag percent={off} />}
      <Link
        to={`/p/${product.slug}`}
        className="block overflow-hidden rounded-t-[8px]"
        tabIndex={-1}
        aria-hidden
      >
        <ProductImage src={image?.sm} alt="" className="aspect-square w-full object-contain" />
      </Link>
      <div className="flex w-full flex-1 flex-col px-3">
        <div className="mb-2 flex min-h-[3.375rem] flex-col">
          <h3 className="mb-1.5 line-clamp-2 font-sans text-[0.8125rem] leading-4 font-bold tracking-normal text-ink">
            <Link
              to={`/p/${product.slug}`}
              className="rounded-sm hover:underline focus-visible:underline focus-ring"
            >
              {product.name}
            </Link>
          </h3>
          <VariantPicker product={product} value={variant?.id} onChange={setVariantId} />
        </div>
        <div className="mt-auto flex items-center justify-between gap-2">
          {variant && (
            <p className="tabular grid min-w-0 text-xs">
              <span className="font-bold text-ink">{formatPaise(variant.price)}</span>
              {variant.mrp > variant.price && (
                <s className="text-ink-3">
                  <span className="sr-only">MRP </span>
                  {formatPaise(variant.mrp)}
                </s>
              )}
            </p>
          )}
          <AddToCart product={product} variant={variant} size="sm" />
        </div>
      </div>
    </article>
  );
}

/**
 * Blinkit's blue offer tag, hanging from a card's top edge: "17%" over "OFF" on a ribbon with
 * a zigzag bottom. `large` is the product page's bigger copy.
 */
export function OfferTag({ percent, large = false }: { percent: number; large?: boolean }) {
  return (
    <span
      className={cn(
        "absolute top-0 z-10 flex items-center justify-center",
        large ? "left-5 h-[42px] w-[43.5px]" : "left-3 h-7 w-[29px]",
      )}
    >
      <svg viewBox="0 0 29 28" className="absolute inset-0 size-full" aria-hidden>
        <path
          d="M28.9499 0C28.3999 0 27.9361 1.44696 27.9361 2.60412V27.9718L24.5708 25.9718L21.2055 27.9718L17.8402 25.9718L14.4749 27.9718L11.1096 25.9718L7.74436 27.9718L4.37907 25.9718L1.01378 27.9718V2.6037C1.01378 1.44655 0.549931 0 0 0H28.9499Z"
          className="fill-tag"
        />
      </svg>
      <span
        className={cn(
          "relative -mt-0.5 text-center leading-[1.1] font-extrabold text-white",
          large ? "w-8 text-[0.8125rem]" : "w-5 text-[9px]",
        )}
      >
        {percent}%<br />
        OFF
      </span>
    </span>
  );
}

/** Whole percent saved against the MRP, or 0. */
export function discountPercent(price: number, mrp: number): number {
  if (mrp <= 0 || price >= mrp) return 0;
  return Math.floor(((mrp - price) / mrp) * 100);
}

/** The product's sizes: a small picker when there's more than one, otherwise the size itself. */
function VariantPicker({
  product,
  value,
  onChange,
}: {
  product: Product;
  value: string | undefined;
  onChange: (id: string) => void;
}) {
  if (product.variants.length <= 1) {
    return (
      <p className="line-clamp-1 text-xs font-medium text-ink-3">{product.variants[0]?.label}</p>
    );
  }
  return (
    <div className="relative w-fit max-w-full min-w-0">
      <select
        aria-label={`Size of ${product.name}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "h-5 max-w-full cursor-pointer appearance-none truncate rounded-[4px] border border-hairline bg-white py-0 pr-5 pl-1.5 text-xs font-medium text-ink-3 transition-colors hover:border-add",
          "focus-visible:border-ring focus-ring",
        )}
      >
        {product.variants.map((v) => (
          <option key={v.id} value={v.id}>
            {v.label}
            {v.stock === 0 ? " (out of stock)" : ""}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-1 size-3 -translate-y-1/2 text-ink-3"
        aria-hidden
      />
    </div>
  );
}

/** A product photo on white, or a basket icon when there's no photo yet. */
export function ProductImage({
  src,
  alt,
  className,
}: {
  src: string | undefined;
  alt: string;
  className?: string;
}) {
  if (!src) {
    return (
      <div
        className={cn("flex items-center justify-center bg-muted text-muted-foreground", className)}
      >
        <ShoppingBasket className="size-1/3" aria-hidden />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      width={320}
      height={320}
      loading="lazy"
      decoding="async"
      className={cn("bg-white object-contain", className)}
    />
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="w-full rounded-[8px] border-[0.5px] border-hairline bg-white pb-3">
      <Skeleton className="aspect-square w-full rounded-t-[8px] rounded-b-none" />
      <div className="grid gap-2 px-3 pt-1">
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-3.5 w-1/3" />
        <div className="flex items-center justify-between pt-2">
          <Skeleton className="h-8 w-12" />
          <Skeleton className="h-8 w-[66px] rounded-[6px]" />
        </div>
      </div>
    </div>
  );
}
