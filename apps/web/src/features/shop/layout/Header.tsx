import { Link } from "react-router";
import { Brand, BrandMark } from "@/components/brand.tsx";
import { LocationButton } from "../location/LocationButton.tsx";

/** The logo and where we deliver. */
export function Header() {
  return (
    <header className="z-30 bg-background md:sticky md:top-0 md:border-b md:bg-background/95 md:backdrop-blur">
      {/* Wider than the page: the side gap is a quarter of the page's, so the bar spans the screen. */}
      <div className="flex h-16 items-center gap-3 px-[max(1rem,calc((100vw-72rem)/8))] md:h-20 md:gap-6">
        <Link
          to="/"
          aria-label="Ankitmart home"
          data-brand-link
          className="shrink-0 rounded-xl focus-ring"
        >
          <BrandMark className="h-9 sm:hidden" />
          <Brand tone="dark" markClassName="h-10" className="max-sm:hidden" />
        </Link>
        <LocationButton className="min-w-0 md:max-w-52 md:shrink-0 lg:max-w-64" />
      </div>
    </header>
  );
}
