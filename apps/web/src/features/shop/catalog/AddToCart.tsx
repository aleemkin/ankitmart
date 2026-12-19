import { Plus } from "lucide-react";
import type { Product, Variant } from "#shared";
import { Button } from "@/components/ui/button.tsx";
import { cn } from "@/lib/utils.ts";
import { cart, useCartQty } from "../cart/cart.ts";
import { deliveryLocation, locationPrompt } from "../location/location.ts";
import { QtyStepper } from "./QtyStepper.tsx";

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
  /** sm: the compact button on product cards. lg: full width, on the product page. */
  size?: "sm" | "md" | "lg";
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
    <QtyStepper
      variantId={variant.id}
      qty={qty}
      max={variant.stock}
      name={name}
      size={size}
      className={className}
    />
  );
}
