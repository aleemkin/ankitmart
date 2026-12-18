import { PackageSearch } from "lucide-react";
import { EmptyState, QueryState, ShowMore } from "@/components/states.tsx";
import { cn } from "@/lib/utils.ts";
import { ProductCard, ProductCardSkeleton } from "./ProductCard.tsx";
import { useProducts } from "./queries.ts";

const GRID = "grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 md:gap-4 lg:grid-cols-5";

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

  if (query.isPending) {
    return (
      <div className={cn(GRID, className)} aria-busy="true">
        {Array.from({ length: 10 }, (_, i) => (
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
