import { type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils.ts";

/**
 * The site's animations (src/assets/lottie, recoloured to the shop's colours; sources in the
 * README there). Each one, and the player, loads only when a page shows it.
 * `loop: false` plays once and holds the last frame, for ones that draw something in. `still` is
 * the point (0 to 1) shown to people who ask for less motion; the last frame by default.
 */
const ART = {
  "empty-cart": { load: () => import("@/assets/lottie/empty-cart.json"), loop: false },
  "empty-box": { load: () => import("@/assets/lottie/empty-box.json"), loop: true },
  "no-results": { load: () => import("@/assets/lottie/no-results.json"), loop: true },
  "not-found": { load: () => import("@/assets/lottie/not-found.json"), loop: true },
  "search-start": { load: () => import("@/assets/lottie/search-start.json"), loop: true },
  location: { load: () => import("@/assets/lottie/location.json"), loop: true },
  "all-done": { load: () => import("@/assets/lottie/all-done.json"), loop: false },
  calendar: { load: () => import("@/assets/lottie/calendar.json"), loop: true },
  market: { load: () => import("@/assets/lottie/market.json"), loop: true, still: 0.5 },
  delivery: { load: () => import("@/assets/lottie/delivery.json"), loop: true, still: 0.5 },
} satisfies Record<string, Art>;

interface Art {
  load: () => Promise<{ default: object }>;
  loop: boolean;
  still?: number;
}

export type LottieName = keyof typeof ART;

/**
 * A Lottie animation, decorative only. People who ask for less motion see one frame, still. If it
 * can't load (offline, or an old page after a deploy) it shows `fallback`.
 */
export function LottieArt({
  name,
  fallback,
  className,
}: {
  name: LottieName;
  fallback?: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let destroy: (() => void) | undefined;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const art: Art = ART[name];
    Promise.all([import("lottie-web/build/player/lottie_light"), art.load()])
      .then(([{ default: lottie }, { default: data }]) => {
        if (cancelled || !ref.current) return;
        const animation = lottie.loadAnimation({
          container: ref.current,
          renderer: "svg",
          loop: art.loop && !still,
          autoplay: !still,
          // The player writes into the data it's given; the imported module is shared.
          animationData: structuredClone(data),
        });
        if (still) {
          const at = Math.round((animation.totalFrames - 1) * (art.still ?? 1));
          animation.goToAndStop(at, true);
        }
        destroy = () => animation.destroy();
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      destroy?.();
    };
  }, [name]);

  if (failed) return fallback ?? null;
  return <div ref={ref} aria-hidden className={cn("[&_svg]:block", className)} />;
}
