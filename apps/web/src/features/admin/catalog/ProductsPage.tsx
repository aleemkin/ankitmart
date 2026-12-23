import { PackagePlus } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { Link } from "react-router";
import { formatPaise } from "#shared";
import { EmptyState, QueryState, ShowMore } from "@/components/states.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { plural } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";
import { ProductImage } from "../../shop/catalog/ProductCard.tsx";
import { AdminPage, LIST, SearchInput } from "../ui.tsx";
import { useAdminCategories, useAdminPincodes, useAdminProducts } from "./queries.ts";

export function ProductsPage() {
  const [q, setQ] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const search = useDeferredValue(q.trim());
  const query = useAdminProducts({
    ...(search && { q: search }),
    ...(categoryId && { categoryId }),
  });
  const categories = useAdminCategories();
  const hiddenCategories = new Set(
    categories.data?.items.filter((c) => !c.isActive).map((c) => c.id),
  );
  const categoryName = new Map(categories.data?.items.map((c) => [c.id, c.name]));
  const pincodes = useAdminPincodes();
  const activeCodes = new Set(pincodes.data?.items.filter((p) => p.isActive).map((p) => p.code));
  const products = query.data?.items ?? [];
  const filtered = Boolean(search || categoryId);

  return (
    <AdminPage
      title="Products"
      subtitle={query.data && plural(query.data.total, "product")}
      actions={
        <Button asChild>
          <Link to="/admin/products/new">
            <PackagePlus className="size-5" aria-hidden />
            Add product
          </Link>
        </Button>
      }
    >
      <div className="grid gap-2 sm:grid-cols-[1fr_14rem]">
        <SearchInput
          label="Search products"
          placeholder="Search by name"
          value={q}
          onChange={setQ}
        />
        <select
          aria-label="Category"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="h-11 rounded-lg border border-input bg-card px-3 focus-ring"
        >
          <option value="">All categories</option>
          {categories.data?.items.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <QueryState query={query}>
        {products.length === 0 ? (
          <EmptyState
            icon={PackagePlus}
            art={filtered ? "no-results" : "empty-box"}
            title={filtered ? "No products match" : "No products yet"}
          >
            {filtered
              ? "Try another name or category."
              : "Add your first product to start selling."}
          </EmptyState>
        ) : (
          <ul className={LIST}>
            {products.map((product) => {
              const lowStock = product.variants.some((v) => v.isActive && v.stock <= 3);
              return (
                <li key={product.id}>
                  <Link
                    to={`/admin/products/${product.id}`}
                    className="flex items-center gap-3 p-3 hover:bg-accent/50 focus-visible:bg-accent focus-visible:outline-none"
                  >
                    <ProductImage
                      src={product.images[0]?.sm}
                      alt=""
                      className={cn(
                        "size-14 shrink-0 rounded-lg border",
                        !product.isActive && "opacity-50",
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 font-semibold">
                        {product.name}
                        {!product.isActive && <Badge variant="secondary">Hidden</Badge>}
                        {product.isActive && hiddenCategories.has(product.categoryId) && (
                          <Badge variant="secondary">Category hidden</Badge>
                        )}
                        {product.isActive && !product.variants.some((v) => v.isActive) && (
                          <Badge variant="secondary">No size on</Badge>
                        )}
                        {product.isActive &&
                          pincodes.data &&
                          !product.pincodes.some((code) => activeCodes.has(code)) && (
                            <Badge variant="secondary">No active pincode</Badge>
                          )}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {categoryName.get(product.categoryId) ?? ""}
                      </p>
                      <p className="tabular text-sm">
                        {product.variants
                          .filter((v) => v.isActive)
                          .map((v) => (
                            <span
                              key={v.id}
                              className={cn(
                                "mr-3 inline-block",
                                v.stock === 0
                                  ? "text-destructive"
                                  : v.stock <= 3 && "text-warning-foreground",
                              )}
                            >
                              {v.label} {formatPaise(v.price)} ·{" "}
                              <span className="font-semibold">{v.stock} left</span>
                            </span>
                          ))}
                      </p>
                    </div>
                    {lowStock && <span className="sr-only">Low stock</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </QueryState>
      <ShowMore query={query} />
    </AdminPage>
  );
}
