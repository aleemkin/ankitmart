import { type PointerEvent, type RefObject, useState } from "react";
import { NoPhoto, Picture } from "@/components/product-image.tsx";

/** How far the zoom card magnifies: 2.5× of the shown photo is about the photo's own 960px. */
const ZOOM = 2.5;

/** What the zoom card shows: a photo, the lens centre on it, and the sizes to draw it at. */
export type Zoom = {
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
export function ZoomImage({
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
      <Picture
        src={src}
        alt={alt}
        width={960}
        height={960}
        loading={eager ? "eager" : "lazy"}
        className="mx-auto aspect-square w-full object-contain max-md:h-64 max-md:w-auto"
        fallback={<NoPhoto className="mx-auto aspect-square w-full max-md:h-64 max-md:w-auto" />}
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
export function ZoomCard({ zoom }: { zoom: Zoom }) {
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
