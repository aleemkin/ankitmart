import { Link } from "react-router";
import type { Category } from "#shared";
import { Page } from "@/components/page.tsx";
import { Button } from "@/components/ui/button.tsx";
import { cn } from "@/lib/utils.ts";
import { ProductCard, ProductCardSkeleton } from "../catalog/ProductCard.tsx";
import { useCategories, useProducts } from "../catalog/queries.ts";
import { HeroCarousel } from "./BannerCarousel.tsx";
import { CategoryGrid } from "./CategoryGrid.tsx";
import { NothingSold } from "./NothingSold.tsx";
import { ShopTicker } from "./ShopTicker.tsx";

/** Home: the banners, the shop's terms scrolling by, categories, then a row of products per category. */
export function HomePage() {
  const categories = useCategories();
  return (
    <Page className="grid grid-cols-1 gap-8 pt-4 md:gap-12">
      <h1 className="sr-only">Ankitmart: groceries and daily essentials</h1>
      <HeroCarousel />
      <ShopTicker />
      <section aria-labelledby="categories" className="grid min-w-0 gap-3 md:gap-4">
        <h2 id="categories" className="sr-only">
          Shop by category
        </h2>
        <CategoryGrid />
      </section>
      <NothingSold />
      {categories.data?.items.map((category) => (
        <CategoryRow key={category.id} category={category} />
      ))}
    </Page>
  );
}

/** Section titles, as Blinkit sets them: plain, bold and dark. */
const ROW_TITLE = "font-sans text-lg font-bold tracking-normal text-ink md:text-2xl";

/**
 * One category's products in a row to swipe through, with a link to see them all. The product
 * page uses it for "More from …", leaving out the product being shown.
 */
export function CategoryRow({
  category,
  title = category.name,
  exclude,
}: {
  category: Category;
  title?: string;
  exclude?: string;
}) {
  const products = useProducts({ category: category.slug });
  const items = (products.data?.items ?? []).filter((product) => product.id !== exclude);
  // After the delivery location changes, the old area's products are held until the new ones come.
  const loading = products.isPending || products.isPlaceholderData;
  if (products.data && !loading && items.length === 0) return null;

  return (
    <section aria-labelledby={`row-${category.id}`} className="grid min-w-0 grid-cols-1 gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={`row-${category.id}`} className={cn(ROW_TITLE, "min-w-0 truncate")}>
          {title}
        </h2>
        <Link
          to={`/c/${category.slug}`}
          className="shrink-0 rounded-md text-base font-medium text-add hover:underline focus-ring md:text-lg"
        >
          see all
        </Link>
      </div>
      {products.isError && !products.data ? (
        <p role="alert" className="flex items-center gap-3 text-sm text-ink-2">
          Couldn't load these products.
          <Button variant="outline" size="sm" onClick={() => void products.refetch()}>
            Try again
          </Button>
        </p>
      ) : (
        <ul className="relative -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-3.5 [scrollbar-width:none] after:w-px after:shrink-0 md:gap-4">
          {loading
            ? Array.from({ length: 5 }, (_, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: placeholders have no identity
                <li key={i} className="w-[9.5rem] shrink-0">
                  <ProductCardSkeleton />
                </li>
              ))
            : items.slice(0, 12).map((product) => (
                <li key={product.id} className="flex w-[9.5rem] shrink-0 snap-start">
                  <ProductCard product={product} />
                </li>
              ))}
        </ul>
      )}
    </section>
  );
}
