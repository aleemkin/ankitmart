import { X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { type PointerEvent, useRef, useState } from "react";
import type { Product } from "#shared";
import { NoPhoto, Picture } from "@/components/product-image.tsx";
import { cn } from "@/lib/utils.ts";

/** The most a photo can be pinched up to. */
const MAX_SCALE = 4;
/** Where a double tap zooms to. */
const TAP_SCALE = 2.5;
/** How far a swipe must go, in pixels, to move to the next photo. */
const SWIPE = 60;

type View = { s: number; x: number; y: number };
const FIT: View = { s: 1, x: 0, y: 0 };

/**
 * Full-screen photos for touch screens: pinch to zoom, drag to look around, double tap to zoom in
 * or out, and swipe sideways to change photo when not zoomed in.
 */
export function PhotoViewer({
  product,
  start,
  onClose,
}: {
  product: Product;
  /** The photo to open on, or null when closed. */
  start: number | null;
  onClose: () => void;
}) {
  const images = product.images;
  const [index, setIndex] = useState(start ?? 0);
  const [view, setView] = useState<View>(FIT);
  const [swipe, setSwipe] = useState(0);
  const [moving, setMoving] = useState(false);
  const [opened, setOpened] = useState(start);
  if (start !== opened) {
    setOpened(start);
    setIndex(start ?? 0);
    setView(FIT);
  }

  const stage = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{
    view: View;
    /** One finger: where it started. Two: their midpoint. */
    x: number;
    y: number;
    /** Two fingers: how far apart they started. */
    dist: number;
    at: number;
    moved: boolean;
  } | null>(null);
  const lastTap = useRef(0);

  /** The stage's centre, so positions can be measured from where the photo scales around. */
  const centre = () => {
    const box = stage.current?.getBoundingClientRect();
    return box
      ? { cx: box.left + box.width / 2, cy: box.top + box.height / 2, w: box.width, h: box.height }
      : { cx: 0, cy: 0, w: 0, h: 0 };
  };

  /** Keeps a zoomed photo from being dragged off the screen. */
  const bound = (v: View): View => {
    const { w, h } = centre();
    const side = Math.min(w, h);
    const mx = Math.max(0, (side * v.s - w) / 2);
    const my = Math.max(0, (side * v.s - h) / 2);
    return {
      s: v.s,
      x: Math.min(Math.max(v.x, -mx), mx),
      y: Math.min(Math.max(v.y, -my), my),
    };
  };

  /** Starts a fresh gesture from whichever fingers are down now. */
  const begin = (moved: boolean, current: View) => {
    const [a, b] = [...pointers.current.values()];
    if (!a) {
      gesture.current = null;
      return;
    }
    gesture.current = b
      ? {
          view: current,
          x: (a.x + b.x) / 2,
          y: (a.y + b.y) / 2,
          dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
          at: Date.now(),
          moved: true,
        }
      : { view: current, x: a.x, y: a.y, dist: 0, at: Date.now(), moved };
  };

  const down = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    setMoving(true);
    begin(pointers.current.size > 1, view);
  };

  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const g = gesture.current;
    if (!g) return;
    const [a, b] = [...pointers.current.values()];
    if (!a) return;
    if (b) {
      // Pinch: scale, keeping the spot between the fingers under them.
      const { cx, cy } = centre();
      const s = Math.min(
        Math.max((g.view.s * Math.hypot(a.x - b.x, a.y - b.y)) / g.dist, 1),
        MAX_SCALE,
      );
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const px = (g.x - cx - g.view.x) / g.view.s;
      const py = (g.y - cy - g.view.y) / g.view.s;
      setView(bound({ s, x: mx - cx - px * s, y: my - cy - py * s }));
      return;
    }
    const dx = a.x - g.x;
    const dy = a.y - g.y;
    if (Math.hypot(dx, dy) > 8) g.moved = true;
    if (g.view.s > 1) setView(bound({ s: g.view.s, x: g.view.x + dx, y: g.view.y + dy }));
    else if (images.length > 1) setSwipe(dx);
  };

  const up = (event: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.delete(event.pointerId)) return;
    const g = gesture.current;
    if (pointers.current.size > 0) {
      // One finger lifted from a pinch: carry on dragging with the other.
      begin(true, view);
      return;
    }
    setMoving(false);
    gesture.current = null;
    if (!g) return;

    if (view.s < 1.05 && view.s !== 1) setView(FIT);
    if (swipe !== 0) {
      if (swipe < -SWIPE && index < images.length - 1) changeTo(index + 1);
      else if (swipe > SWIPE && index > 0) changeTo(index - 1);
      setSwipe(0);
      return;
    }
    if (g.moved || Date.now() - g.at > 300) return;

    // A quick tap: a second one soon after zooms in on that spot, or back out.
    const now = Date.now();
    if (now - lastTap.current < 300) {
      lastTap.current = 0;
      if (view.s > 1) setView(FIT);
      else {
        const { cx, cy } = centre();
        setView(
          bound({
            s: TAP_SCALE,
            x: -(event.clientX - cx) * (TAP_SCALE - 1),
            y: -(event.clientY - cy) * (TAP_SCALE - 1),
          }),
        );
      }
    } else lastTap.current = now;
  };

  const changeTo = (i: number) => {
    setIndex(i);
    setView(FIT);
  };

  const image = images[index];
  return (
    <DialogPrimitive.Root open={start !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-50 flex flex-col bg-white pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] outline-none"
        >
          <DialogPrimitive.Title className="sr-only">{product.name} photos</DialogPrimitive.Title>
          <div className="flex items-center justify-between px-4 py-2">
            <span className="text-sm font-medium text-ink-2 tabular-nums">
              {images.length > 1 ? `${index + 1} / ${images.length}` : ""}
            </span>
            <DialogPrimitive.Close
              aria-label="Close photos"
              className="-mr-2 flex size-11 items-center justify-center rounded-full text-ink focus-ring"
            >
              <X className="size-6" />
            </DialogPrimitive.Close>
          </div>
          <div
            ref={stage}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            className="relative flex flex-1 touch-none items-center justify-center overflow-hidden select-none"
          >
            {image && (
              <Picture
                key={image.id}
                src={image.lg}
                alt={index === 0 ? product.name : `${product.name}, photo ${index + 1}`}
                draggable={false}
                className={cn(
                  "aspect-square max-h-full w-full object-contain will-change-transform",
                  !moving && "transition-transform duration-200 ease-out",
                )}
                style={{
                  transform: `translate(${view.x + swipe}px, ${view.y}px) scale(${view.s})`,
                }}
                fallback={<NoPhoto className="aspect-square max-h-full w-full" />}
              />
            )}
          </div>
          {images.length > 1 && (
            <div className="flex justify-center gap-1.5 py-4" aria-hidden>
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
          )}
          <p className="pb-3 text-center text-xs text-muted-foreground">
            Pinch or double tap to zoom
          </p>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
