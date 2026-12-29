import { useEffect, useState } from "react";
import type { Banner } from "#shared";
import { Picture } from "@/components/product-image.tsx";
import {
  Carousel,
  type CarouselApi,
  CarouselContent,
  CarouselItem,
} from "@/components/ui/carousel.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { cn } from "@/lib/utils.ts";
import { useBanners } from "../catalog/queries.ts";
import { SideCard } from "./SideCard.tsx";

/**
 * Every slide has the banners' own 2:1 shape, so nothing is cut off and the page never jumps while
 * swiping. The same picture shows on every screen size.
 */
const FRAME = "aspect-[2/1]";

/** The banners and, on wide screens, the column of cards beside them. */
const LAYOUT = "grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]";

/**
 * The top of the home page: the admin's banners in one carousel and, on wide screens, two
 * animated cards stacked beside it.
 * Slides move on by themselves every few seconds and can be swiped; there are no buttons.
 */
export function HeroCarousel() {
  const banners = useBanners();
  const items = banners.data?.items ?? [];
  const count = items.length;
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);

  // Moves on by itself every 5 seconds, counted again after every change, so a slide someone
  // swiped to still gets its full time. It holds still only while a finger or mouse button is
  // down on it, or the tab is hidden. With "reduce motion" on, slides switch without sliding.
  useEffect(() => {
    if (!api || count < 2) return;
    const instant = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const root = api.rootNode();
    let held = false;
    let timer = 0;
    const restart = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (held || document.hidden) restart();
        else api.scrollNext(instant);
      }, 5000);
    };
    const hold = () => {
      held = true;
    };
    const release = () => {
      held = false;
    };
    root.addEventListener("pointerdown", hold);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    api.on("select", restart);
    restart();
    return () => {
      window.clearTimeout(timer);
      root.removeEventListener("pointerdown", hold);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      api.off("select", restart);
    };
  }, [api, count]);

  useEffect(() => {
    if (!api) return;
    const update = () => setCurrent(api.selectedScrollSnap());
    update();
    api.on("select", update);
    api.on("reInit", update);
    return () => {
      api.off("select", update);
      api.off("reInit", update);
    };
  }, [api]);

  if (banners.isPending) {
    return (
      <div className={LAYOUT}>
        <Skeleton className={cn("w-full rounded-[2rem]", FRAME)} />
        <Skeleton className="hidden rounded-[2rem] lg:block" />
      </div>
    );
  }
  // No banners yet: nothing at the top, rather than an empty frame.
  if (count === 0) return null;

  return (
    <div className={LAYOUT}>
      <section aria-roledescription="carousel" aria-label="Offers" className="relative min-w-0">
        <Carousel setApi={setApi} opts={{ loop: count > 1 }}>
          <CarouselContent>
            {items.map((banner, index) => (
              <CarouselItem
                key={banner.id}
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${count}`}
              >
                <BannerSlide banner={banner} first={index === 0} />
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>
        {count > 1 && (
          <div
            aria-hidden
            className="pointer-events-none absolute bottom-3 left-4 flex items-center rounded-full bg-black/20 px-1.5 py-0.5 backdrop-blur-sm md:bottom-5 md:left-7"
          >
            {Array.from({ length: count }, (_, index) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: the slides are fixed in order
                key={index}
                className="flex size-4 items-center justify-center"
              >
                <span
                  className={cn(
                    "h-1.5 rounded-full bg-white transition-all",
                    index === current ? "w-5" : "w-1.5 opacity-60",
                  )}
                />
              </span>
            ))}
          </div>
        )}
      </section>
      {/* Two cards stacked beside the banners, sharing their height between them. */}
      <div className="relative hidden lg:block">
        <div className="absolute inset-0 grid grid-rows-2 gap-4">
          <SideCard art="market" />
          <SideCard art="delivery" />
        </div>
      </div>
    </div>
  );
}

/**
 * An admin banner, filling the whole slide edge to edge. Banners are pictures, not links. One that
 * doesn't load leaves the plain grey frame.
 */
function BannerSlide({ banner, first }: { banner: Banner; first: boolean }) {
  return (
    <div className={cn("overflow-hidden rounded-[2rem] bg-muted", FRAME)}>
      <Picture
        src={banner.image.url}
        alt=""
        width={1656}
        height={828}
        loading={first ? "eager" : "lazy"}
        className="size-full object-cover"
      />
    </div>
  );
}
