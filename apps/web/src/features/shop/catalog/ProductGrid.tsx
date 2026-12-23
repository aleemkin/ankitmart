import { PackageSearch } from "lucide-react";
import { EmptyState, QueryState, ShowMore } from "@/components/states.tsx";
import { cn } from "@/lib/utils.ts";
import { ProductCard, ProductCardSkeleton } from "./ProductCard.tsx";
import { useProducts } from "./queries.ts";

/**
 * As many cards a row as fit, and never fewer than two, so a card stays about as wide as in the
 * home rows on every screen instead of stretching.
 */
const GRID =
  "grid grid-cols-[repeat(auto-fill,minmax(min(9rem,calc(50%-0.5rem)),1fr))] gap-3 md:gap-4";

/** Products for a category or a search, 20 at a time with "Show more". */
export function ProductGrid({
  category,
  q,
  emptyTitle = "Nothing here yet",
  emptyText,
  className,
}: {
  category?: string;
  q?: string;
  emptyTitle?: string;
  emptyText?: string;
  /** Columns for a narrower space, such as beside the category rail. */
  className?: string;
}) {
  const query = useProducts({
    ...(category && { category }),
    ...(q && { q }),
  });

  // Placeholder data is the last category or search: never show it under the new name.
  if (query.isPending || query.isPlaceholderData) {
    return (
      <div className={cn(GRID, className)} aria-busy="true">
        {Array.from({ length: 12 }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: placeholders have no identity
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    );
  }
  if (!query.data) return <QueryState query={query} />;

  const { items: products, total } = query.data;
  if (products.length === 0) {
    return (
      <EmptyState icon={PackageSearch} art={q ? "no-results" : "empty-box"} title={emptyTitle}>
        {emptyText}
      </EmptyState>
    );
  }

  return (
    <div>
      <ul className={cn(GRID, className)}>
        {products.map((product) => (
          <li key={product.id} className="flex">
            <div className="flex w-full flex-col [&>article]:flex-1">
              <ProductCard product={product} />
            </div>
          </li>
        ))}
      </ul>
      {query.hasNextPage && (
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Showing {products.length} of {total}
        </p>
      )}
      <ShowMore query={query} label="Show more products" />
    </div>
  );
}
