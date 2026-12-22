import { Link, useParams } from "react-router";
import { Page } from "@/components/page.tsx";
import { plural } from "@/lib/format.ts";
import { ProductGrid } from "./ProductGrid.tsx";
import { useCategories, useProducts } from "./queries.ts";

/** A category: its name and item count, then its products. CategoryBar, above, switches to another. */
export function CategoryPage() {
  const { slug = "" } = useParams();
  const categories = useCategories();
  const items = categories.data?.items ?? [];
  const category = items.find((c) => c.slug === slug);
  const products = useProducts({ category: slug });
  const total = products.data?.total;

  return (
    <Page className="grid grid-cols-1 gap-6 pt-4">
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
            <p className="shrink-0 text-sm text-muted-foreground">{plural(total, "item")}</p>
          )}
        </div>
      </header>
      <ProductGrid
        category={slug}
        emptyTitle="Nothing in this category yet"
        emptyText="Try another category, or search for what you need."
      />
    </Page>
  );
}
