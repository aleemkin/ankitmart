import { ChevronLeft, ChevronRight } from "lucide-react";
import { type PointerEvent, type ReactNode, type RefObject, useRef, useState } from "react";
import type { Product } from "#shared";
import { ProductImage } from "@/components/product-image.tsx";
import { cn } from "@/lib/utils.ts";
import { OfferTag } from "../ProductCard.tsx";
import { PhotoViewer } from "./PhotoViewer.tsx";

/**
 * The photos: a strip to swipe on phones, with thumbnails down the side on wide screens and small
 * arrows to step through them. With a mouse on a wide screen, a lens follows the cursor and a zoom
 * card beside the photo shows that spot magnified. On touch screens, tapping a photo opens it full
 * screen to pinch and zoom.
 */
export function Gallery({ product, off }: { product: Product; off: number }) {
  const scroller = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState<Zoom | null>(null);
  const [viewing, setViewing] = useState<number | null>(null);
  const images = product.images;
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
              <img src={img.sm} alt="" className="size-full object-contain" />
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
                  onOpen={() => setViewing(i)}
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
      <PhotoViewer product={product} start={viewing} onClose={() => setViewing(null)} />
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

/** How far the zoom card magnifies: 2.5× of the shown photo is about the photo's own 960px. */
const ZOOM = 2.5;

/** What the zoom card shows: a photo, the lens centre on it, and the sizes to draw it at. */
type Zoom = {
  src: string;
  /** The lens centre, in pixels on the shown photo. */
  x: number;
  y: number;
  /** The shown photo's size. */
  w: number;
  h: number;
  /** The card's size: the same as the photo frame. */
  cardW: number;
  cardH: number;
};

/**
 * A product photo that, with a mouse on a wide screen, shows a lens over the spot the zoom card
 * magnifies. The lens is the card's size divided by the zoom, and stays inside the photo. On touch
 * screens a tap opens the full-screen viewer instead; swiping the strip still works.
 */
function ZoomImage({
  src,
  alt,
  eager,
  frame,
  onZoom,
  onOpen,
}: {
  src: string;
  alt: string;
  eager: boolean;
  frame: RefObject<HTMLDivElement | null>;
  onZoom: (zoom: Zoom | null) => void;
  onOpen: () => void;
}) {
  const [lens, setLens] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  const follow = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || !window.matchMedia("(min-width: 1024px)").matches) return;
    const box = event.currentTarget.getBoundingClientRect();
    const card = frame.current?.getBoundingClientRect();
    if (!card) return;
    const w = Math.min(card.width / ZOOM, box.width);
    const h = Math.min(card.height / ZOOM, box.height);
    const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
    const x = clamp(event.clientX - box.left, w / 2, box.width - w / 2);
    const y = clamp(event.clientY - box.top, h / 2, box.height - h / 2);
    setLens({ x, y, w, h });
    onZoom({ src, x, y, w: box.width, h: box.height, cardW: card.width, cardH: card.height });
  };
  const leave = () => {
    setLens(null);
    onZoom(null);
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the tap only opens the touch-screen viewer; the photo itself is not a control.
    // biome-ignore lint/a11y/useKeyWithClickEvents: as above, keyboards have the photo arrows instead.
    <div
      onPointerEnter={follow}
      onPointerMove={follow}
      onPointerLeave={leave}
      onClick={() => window.matchMedia("(hover: none)").matches && onOpen()}
      className="relative lg:cursor-crosshair"
    >
      <img
        src={src}
        alt={alt}
        width={960}
        height={960}
        loading={eager ? "eager" : "lazy"}
        className="mx-auto aspect-square w-full object-contain max-md:h-64 max-md:w-auto"
      />
      {lens && (
        <span
          aria-hidden
          className="pointer-events-none absolute rounded-md border border-ink/20 bg-white/40"
          style={{
            width: lens.w,
            height: lens.h,
            left: lens.x - lens.w / 2,
            top: lens.y - lens.h / 2,
          }}
        />
      )}
    </div>
  );
}

/** The magnified view, the same size as the photo frame, just to its right over the details. */
function ZoomCard({ zoom }: { zoom: Zoom }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute top-0 left-[calc(100%+1rem)] hidden overflow-hidden rounded-2xl border border-hairline bg-white bg-no-repeat shadow-[0_16px_40px_-12px_rgba(16,20,24,0.35)] lg:block"
      style={{
        width: zoom.cardW,
        height: zoom.cardH,
        backgroundImage: `url("${zoom.src}")`,
        backgroundSize: `${zoom.w * ZOOM}px ${zoom.h * ZOOM}px`,
        // The lens centre lands in the card's middle.
        backgroundPosition: `${zoom.cardW / 2 - zoom.x * ZOOM}px ${zoom.cardH / 2 - zoom.y * ZOOM}px`,
      }}
    />
  );
}
