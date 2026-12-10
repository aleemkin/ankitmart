import { Minus, Plus } from "lucide-react";
import type { Product, Variant } from "#shared";
import { Button } from "@/components/ui/button.tsx";
import { cn } from "@/lib/utils.ts";
import { cart, MAX_QTY, useCartQty } from "../cart/cart.ts";
import { deliveryLocation, locationPrompt } from "../location/location.ts";

/** sm: the compact button on product cards. lg: full width, on the product page. */
type Shape = "sm" | "md" | "lg";

/**
 * "Add" for a product size, which turns into − 2 + once it's in the cart. Without a delivery
 * location it asks for one first, because what can be ordered depends on the pincode.
 */
export function AddToCart({
  product,
  variant,
  size = "md",
  className,
}: {
  product: Product;
  variant: Variant | undefined;
  size?: Shape;
  className?: string;
}) {
  const qty = useCartQty(variant?.id);
  const location = deliveryLocation.use();
  const small = size === "sm";
  const height = size === "lg" ? "h-12" : "h-10";

  if (!variant || variant.stock === 0) {
    if (small) {
      return (
        <span
          className={cn(
            "flex h-8 items-center justify-center px-1 text-xs font-semibold text-ink-3",
            className,
          )}
        >
          Out of stock
        </span>
      );
    }
    return (
      <Button variant="secondary" disabled className={cn(height, "w-full", className)}>
        Out of stock
      </Button>
    );
  }

  const name = `${product.name} ${variant.label}`;
  const max = Math.min(variant.stock, MAX_QTY);
  const add = () => {
    if (!location) {
      locationPrompt.open("Set your delivery pincode to add items to your cart.");
      return;
    }
    cart.add({
      productId: product.id,
      variantId: variant.id,
      slug: product.slug,
      name: product.name,
      variantLabel: variant.label,
      price: variant.price,
      mrp: variant.mrp,
      image: product.images[0]?.sm ?? null,
    });
  };

  if (qty === 0) {
    return (
      <Button
        variant={small ? "outline" : "default"}
        className={cn(
          height,
          "font-bold",
          small
            ? "h-8 min-w-[66px] rounded-[6px] border-add bg-add-soft px-0 py-1 text-[0.8125rem] font-semibold text-add shadow-none hover:bg-add hover:text-white"
            : "w-full rounded-2xl",
          className,
        )}
        aria-label={`Add ${name} to cart`}
        onClick={add}
      >
        {size === "lg" ? (
          <>
            <Plus className="size-4" aria-hidden />
            Add to cart
          </>
        ) : (
          "ADD"
        )}
      </Button>
    );
  }

  return (
    <div
      className={cn(
        "flex items-center justify-between",
        small
          ? "h-8 w-[66px] rounded-[6px] bg-add text-[0.8125rem] text-white"
          : "w-full rounded-2xl bg-primary text-primary-foreground",
        height,
        className,
      )}
    >
      <button
        type="button"
        aria-label={`Remove one ${name}`}
        onClick={() => cart.setQty(variant.id, qty - 1)}
        className={cn(STEP, "rounded-l-[inherit]", small ? "w-[1.375rem]" : "w-11")}
      >
        <Minus className={small ? "size-3.5" : "size-4"} aria-hidden />
      </button>
      <span className="tabular font-bold" aria-live="polite">
        {qty}
        <span className="sr-only"> {name} in cart</span>
      </span>
      <button
        type="button"
        aria-label={`Add one more ${name}`}
        disabled={qty >= max}
        onClick={() => cart.setQty(variant.id, qty + 1)}
        className={cn(
          STEP,
          "rounded-r-[inherit] disabled:opacity-40",
          small ? "w-[1.375rem]" : "w-11",
        )}
      >
        <Plus className={small ? "size-3.5" : "size-4"} aria-hidden />
      </button>
    </div>
  );
}

/** The − and + buttons. */
const STEP =
  "flex h-full shrink-0 items-center justify-center transition-colors hover:bg-black/10 focus-visible:ring-[3px] focus-visible:ring-white/60 focus-visible:outline-none";
