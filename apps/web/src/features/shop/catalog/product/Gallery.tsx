import { ChevronLeft, ChevronRight } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import type { Product } from "#shared";
import { ProductImage } from "@/components/product-image.tsx";
import { cn } from "@/lib/utils.ts";
import { OfferTag } from "../ProductCard.tsx";
import { PhotoViewer } from "./PhotoViewer.tsx";
import { type Zoom, ZoomCard, ZoomImage } from "./ZoomImage.tsx";

/**
 * The photos: a strip to swipe on phones, with thumbnails down the side on wide screens and small
 * arrows to step through them. With a mouse on a wide screen, a lens follows the cursor and a zoom
 * card beside the photo shows that spot magnified. On touch screens, tapping a photo opens it full
 * screen to pinch and zoom. That adds a step to the browser's history, so Back closes the photo.
 */
export function Gallery({ product, off }: { product: Product; off: number }) {
  const scroller = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState<Zoom | null>(null);
  const images = product.images;
  const navigate = useNavigate();
  const location = useLocation();
  const photo = (location.state as { photo?: number } | null)?.photo;
  const viewing = photo !== undefined && images[photo] ? photo : null;
  const view = (i: number) =>
    // Without preventScrollReset the page behind the photo would jump to its top.
    navigate(location, { state: { ...location.state, photo: i }, preventScrollReset: true });
  const go = (i: number) => {
    const el = scroller.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: i * el.clientWidth, behavior: reduce ? "auto" : "smooth" });
  };

  // Raised above the details column, so the zoom card covers it rather than sliding under it.
  return (
    <div className="flex min-w-0 gap-4 md:sticky md:top-28 md:z-10 md:self-start">
      {images.length > 1 && (
        <div className="hidden max-h-[28rem] shrink-0 flex-col gap-3 overflow-y-auto [scrollbar-width:none] md:flex">
          {images.map((img, i) => (
            <button
              key={img.id}
              type="button"
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === index}
              onClick={() => go(i)}
              className={cn(
                "size-14 shrink-0 overflow-hidden rounded-xl bg-white p-1 focus-ring",
                i === index ? "border-2 border-ink" : "border border-hairline",
              )}
            >
              <ProductImage src={img.sm} alt="" className="size-full" />
            </button>
          ))}
        </div>
      )}
      <div
        ref={frame}
        className="relative min-w-0 flex-1 overflow-hidden rounded-2xl border border-hairline bg-white"
      >
        <div
          ref={scroller}
          onScroll={(e) =>
            setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))
          }
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]"
        >
          {images.length > 0 ? (
            images.map((img, i) => (
              <div key={img.id} className="w-full shrink-0 snap-center p-4 md:p-8">
                <ZoomImage
                  src={img.lg}
                  alt={i === 0 ? product.name : `${product.name}, photo ${i + 1}`}
                  eager={i === 0}
                  frame={frame}
                  onZoom={setZoom}
                  onOpen={() => void view(i)}
                />
              </div>
            ))
          ) : (
            <ProductImage src={undefined} alt="" className="aspect-square w-full max-md:h-64" />
          )}
        </div>
        {off > 0 && <OfferTag percent={off} large />}
        {images.length > 1 && (
          <>
            {/* Phones: dots for where you are. */}
            <div
              className="absolute inset-x-0 bottom-2.5 flex justify-center gap-1.5 md:hidden"
              aria-hidden
            >
              {images.map((img, i) => (
                <span
                  key={img.id}
                  className={cn(
                    "h-1.5 rounded-full transition-all",
                    i === index ? "w-4 bg-ink" : "w-1.5 bg-hairline-strong",
                  )}
                />
              ))}
            </div>
            <div className="absolute right-3 bottom-3 hidden gap-2 md:flex">
              <GalleryArrow
                label="Previous photo"
                disabled={index === 0}
                onClick={() => go(index - 1)}
              >
                <ChevronLeft className="size-4" />
              </GalleryArrow>
              <GalleryArrow
                label="Next photo"
                disabled={index === images.length - 1}
                onClick={() => go(index + 1)}
              >
                <ChevronRight className="size-4" />
              </GalleryArrow>
            </div>
          </>
        )}
      </div>
      {zoom && <ZoomCard zoom={zoom} />}
      <PhotoViewer product={product} start={viewing} onClose={() => void navigate(-1)} />
    </div>
  );
}

function GalleryArrow({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-8 items-center justify-center rounded-full border border-hairline bg-white text-ink-2 shadow-sm hover:text-foreground focus-ring disabled:invisible"
    >
      {children}
    </button>
  );
}
