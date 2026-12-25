import { ShoppingBasket } from "lucide-react";
import { cn } from "@/lib/utils.ts";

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
