import { ShoppingBasket } from "lucide-react";
import { type ComponentProps, type ReactNode, useState } from "react";
import { cn } from "@/lib/utils.ts";

/** A picture, or `fallback` when there is none or it doesn't load (a weak signal, say). */
export function Picture({
  src,
  alt,
  fallback = null,
  ...props
}: Omit<ComponentProps<"img">, "src"> & {
  src: string | undefined;
  alt: string;
  fallback?: ReactNode;
}) {
  // Remembers which one failed, so another picture in the same place still gets its try.
  const [failed, setFailed] = useState<string>();
  if (!src || src === failed) return fallback;
  return <img {...props} src={src} alt={alt} onError={() => setFailed(src)} />;
}

/** A product photo on white, or a basket icon when there's no photo to show. */
export function ProductImage({
  src,
  alt,
  className,
}: {
  src: string | undefined;
  alt: string;
  className?: string;
}) {
  return (
    <Picture
      src={src}
      alt={alt}
      width={320}
      height={320}
      loading="lazy"
      decoding="async"
      className={cn("bg-white object-contain", className)}
      fallback={<NoPhoto className={className} />}
    />
  );
}

/** The basket in place of a photo. */
export function NoPhoto({ className }: { className?: string | undefined }) {
  return (
    <div
      className={cn("flex items-center justify-center bg-muted text-muted-foreground", className)}
    >
      <ShoppingBasket className="size-1/3" aria-hidden />
    </div>
  );
}
