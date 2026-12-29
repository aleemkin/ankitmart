import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import type { Product, Variant } from "#shared";
import { formatPaise } from "#shared";
import { ProductImage } from "@/components/product-image.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { discountPercent } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";
import { AddToCart } from "./AddToCart.tsx";
import { firstSize } from "./first-size.ts";

/**
 * One product, laid out like Blinkit's cards: the photo on white, the name in two lines, the
 * size in grey, then the price on the left and ADD on the right. A product on offer (price
 * below MRP) also gets the blue "17% OFF" tag and its MRP struck through, which always go
 * together because the percent comes from those two prices.
 */
export function ProductCard({ product }: { product: Product }) {
  const [variantId, setVariantId] = useState(() => firstSize(product.variants)?.id);
  const variant = product.variants.find((v) => v.id === variantId) ?? firstSize(product.variants);
  // The product page then starts with the size shown here.
  const link = { to: `/p/${product.slug}`, state: { variantId: variant?.id } };
  const image = product.images[0];
  const off = variant ? discountPercent(variant.price, variant.mrp) : 0;

  return (
    <article className="relative flex h-full w-full flex-col justify-between gap-0.5 rounded-[8px] border-[0.5px] border-hairline bg-white pb-2 shadow-[0_2px_12px_rgba(0,0,0,0.12)]">
      {off > 0 && <OfferTag percent={off} />}
      <Link
        {...link}
        className="block overflow-hidden rounded-t-[8px] p-1.5"
        tabIndex={-1}
        aria-hidden
      >
        <ProductImage
          src={image?.sm}
          alt=""
          className="aspect-square h-auto w-full rounded-[6px] object-contain"
        />
      </Link>
      <div className="flex w-full flex-1 flex-col px-2.5">
        <div className="mb-1 flex min-h-14 flex-col">
          <h3 className="mb-1 line-clamp-2 font-sans text-[0.8125rem] leading-4 font-bold tracking-normal text-ink">
            <Link
              {...link}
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
          {/* Above the size picker, whose tall unseen part may reach this row. */}
          <div className="relative z-[1] shrink-0">
            <AddToCart product={product} variant={variant} size="sm" />
          </div>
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
  const text = (v: Variant) => `${v.label}${v.stock === 0 ? " (out of stock)" : ""}`;
  const shown = product.variants.find((v) => v.id === value);
  return (
    <div className="relative w-fit max-w-full min-w-0">
      {/* Unseen, and 44px high so that a finger finds it. The small box below is what shows. */}
      <select
        aria-label={`Size of ${product.name}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="peer absolute inset-x-0 -top-1 h-11 w-full cursor-pointer text-base opacity-0"
      >
        {product.variants.map((v) => (
          <option key={v.id} value={v.id}>
            {text(v)}
          </option>
        ))}
      </select>
      <span
        aria-hidden
        className="block h-5 truncate rounded-[4px] border border-hairline bg-white pr-5 pl-1.5 text-xs leading-[1.125rem] font-medium text-ink-3 transition-colors peer-hover:border-add peer-focus-visible:border-ring peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50"
      >
        {shown && text(shown)}
      </span>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-1 size-3 -translate-y-1/2 text-ink-3"
        aria-hidden
      />
    </div>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="w-full rounded-[8px] border-[0.5px] border-hairline bg-white pb-2 shadow-[0_2px_12px_rgba(0,0,0,0.12)]">
      <div className="p-1.5">
        <Skeleton className="aspect-square w-full rounded-[6px]" />
      </div>
      <div className="grid gap-1.5 px-2.5">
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
