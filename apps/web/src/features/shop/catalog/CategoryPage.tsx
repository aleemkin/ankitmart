import { ShoppingBasket } from "lucide-react";
import { Link, useParams } from "react-router";
import { Page } from "@/components/page.tsx";
import { cn } from "@/lib/utils.ts";
import { ProductGrid } from "./ProductGrid.tsx";
import { useCategories, useProducts } from "./queries.ts";

/** A category: its name and item count, a row of every category to switch to, then its products. */
export function CategoryPage() {
  const { slug = "" } = useParams();
  const categories = useCategories();
  const items = categories.data?.items ?? [];
  const category = items.find((c) => c.slug === slug);
  const products = useProducts({ category: slug });
  const total = products.data?.pages[0]?.total;

  return (
    <Page className="grid gap-6 pt-4">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <ol className="flex items-center gap-2">
          <li>
            <Link to="/" className="rounded hover:text-foreground hover:underline">
              Home
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li>
            <Link to="/categories" className="rounded hover:text-foreground hover:underline">
              Categories
            </Link>
          </li>
          <li aria-hidden>/</li>
          <li aria-current="page" className="truncate font-semibold text-foreground">
            {category?.name ?? "…"}
          </li>
        </ol>
      </nav>
      <header className="grid gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="font-sans text-2xl font-bold tracking-normal text-ink md:text-3xl">
            {category?.name ?? (categories.isPending ? "Loading…" : "Category")}
          </h1>
          {total !== undefined && (
            <p className="shrink-0 text-sm text-muted-foreground">
              {total} {total === 1 ? "item" : "items"}
            </p>
          )}
        </div>
        {/* Every category, to switch without going back. */}
        <nav aria-label="Categories" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none]">
          <ul className="flex w-max gap-2 pb-1">
            {items.map((c) => (
              <li key={c.id}>
                <Link
                  to={`/c/${c.slug}`}
                  aria-current={c.slug === slug ? "page" : undefined}
                  className={cn(
                    "flex h-9 items-center gap-2 rounded-full border py-1 pr-3.5 pl-1 text-sm font-semibold whitespace-nowrap transition-colors focus-ring",
                    c.slug === slug
                      ? "border-add bg-add-soft text-add"
                      : "border-hairline bg-white text-ink hover:border-add/50",
                  )}
                >
                  {c.image ? (
                    <img
                      src={c.image.url}
                      alt=""
                      className="size-7 rounded-full bg-tile object-contain"
                    />
                  ) : (
                    <ShoppingBasket className="ml-1.5 size-4" aria-hidden />
                  )}
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <ProductGrid
        category={slug}
        emptyTitle="Nothing in this category yet"
        emptyText="Try another category, or search for what you need."
      />
    </Page>
  );
}
