import { Page } from "@/components/page.tsx";
import { HeroCarousel } from "./BannerCarousel.tsx";
import { ShopTicker } from "./ShopTicker.tsx";

/** Home: the banners, then the shop's terms scrolling by. */
export function HomePage() {
  return (
    <Page className="grid grid-cols-1 gap-8 pt-4 md:gap-12">
      <h1 className="sr-only">Ankitmart: groceries and daily essentials</h1>
      <HeroCarousel />
      <ShopTicker />
    </Page>
  );
}
