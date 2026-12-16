import { PackageSearch } from "lucide-react";
import { EmptyState, LoadError } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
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
  if (query.isError) return <LoadError error={query.error} onRetry={() => void query.refetch()} />;

  const products = query.data.pages.flatMap((page) => page.items);
  if (products.length === 0) {
    return (
      <EmptyState icon={PackageSearch} art={q ? "no-results" : "empty-box"} title={emptyTitle}>
        {emptyText}
      </EmptyState>
    );
  }

  const total = query.data.pages[0]?.total ?? products.length;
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
        <div className="mt-6 flex flex-col items-center gap-2">
          <p className="text-sm text-muted-foreground">
            Showing {products.length} of {total}
          </p>
          <Button
            variant="outline"
            onClick={() => void query.fetchNextPage()}
            disabled={query.isFetchingNextPage}
          >
            {query.isFetchingNextPage ? "Loading…" : "Show more products"}
          </Button>
        </div>
      )}
    </div>
  );
}
