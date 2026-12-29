import { Search } from "lucide-react";
import { useSearchParams } from "react-router";
import { Page, TabTitle } from "@/components/page.tsx";
import { EmptyState } from "@/components/states.tsx";
import { CategoryGrid } from "../home/CategoryGrid.tsx";
import { SearchBox } from "../layout/SearchBox.tsx";
import { ProductGrid } from "./ProductGrid.tsx";
import { useProducts } from "./queries.ts";

export function SearchPage() {
  const [params] = useSearchParams();
  // The API takes up to 60 letters, like the search box; a link can hold more.
  const q = (params.get("q") ?? "").trim().slice(0, 60);
  // The same query the results list makes (shared, not repeated); nothing to ask without a word.
  const results = useProducts({ q }, Boolean(q));
  const noResults = Boolean(q) && !results.isPlaceholderData && results.data?.total === 0;

  return (
    <Page className="grid grid-cols-1 gap-4">
      {q && <TabTitle name={`Search: ${q}`} />}
      <SearchBox className="md:hidden" autoFocus={!q} />
      <h1 className="text-xl font-semibold">{q ? `Results for “${q}”` : "Search"}</h1>
      {q ? (
        <ProductGrid
          q={q}
          emptyTitle={`No products match “${q}” in your area`}
          emptyText="Check the spelling, or try a shorter word. Or browse a category below."
        />
      ) : (
        <EmptyState icon={Search} art="search-start" title="What are you looking for?">
          Search by product name, such as atta, milk or detergent.
        </EmptyState>
      )}
      {/* Somewhere to go when there's nothing (or nothing found) to show. */}
      {(!q || noResults) && (
        <section aria-labelledby="browse" className="grid gap-3">
          <h2 id="browse" className="text-base font-semibold">
            Browse categories
          </h2>
          <CategoryGrid />
        </section>
      )}
    </Page>
  );
}
