import { ChevronRight, PackageX } from "lucide-react";
import { useCallback, useState } from "react";
import { Link, useParams } from "react-router";
import { Page } from "@/components/page.tsx";
import { Price } from "@/components/price.tsx";
import { EmptyState, QueryState } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { discountPercent } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";
import { CategoryRow } from "../home/HomePage.tsx";
import { payBy } from "../payment-methods.ts";
import { useSettings } from "../queries.ts";
import { AddToCart } from "./AddToCart.tsx";
import { FloatingAdd } from "./product/FloatingAdd.tsx";
import { Gallery } from "./product/Gallery.tsx";
import { PriceBlock } from "./product/PriceBlock.tsx";
import { DetailsTable, TrustMarkers } from "./product/ProductDetails.tsx";
import { useCategories, useProduct } from "./queries.ts";

export function ProductPage() {
  const { slug = "" } = useParams();
  const query = useProduct(slug);
  const categories = useCategories();
  const settings = useSettings();
  const [variantId, setVariantId] = useState<string>();
  // Whether the main Add button is out of sight, above or below (then the floating one shows).
  const [addHidden, setAddHidden] = useState(false);
  // Watches the Add button from when it appears (after loading) until it goes (React 19 ref cleanup).
  const addRef = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    // The bottom margin leaves out the strip the floating Add card covers on phones.
    const observer = new IntersectionObserver(
      ([entry]) => setAddHidden(!!entry && !entry.isIntersecting),
      { rootMargin: "0px 0px -96px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // 400: the link is mistyped, so no product can have it.
  if (query.error?.status === 404 || query.error?.status === 400) {
    return (
      <EmptyState
        icon={PackageX}
        art="empty-box"
        title="This product isn't available"
        action={
          <Button asChild>
            <Link to="/">Back to the shop</Link>
          </Button>
        }
      >
        It may have been removed, or it isn't sold in your area.
      </EmptyState>
    );
  }
  if (!query.data) return <QueryState query={query} />;

  const product = query.data;
  const variant =
    product.variants.find((v) => v.id === variantId) ??
    product.variants.find((v) => v.stock > 0) ??
    product.variants[0];
  const category = categories.data?.items.find((c) => c.id === product.categoryId);
  const off = variant ? discountPercent(variant.price, variant.mrp) : 0;
  const pay = settings.data ? payBy(settings.data) : "";

  return (
    <Page className="grid gap-5 pt-4 max-md:pb-20">
      <nav aria-label="Breadcrumb" className="text-sm text-ink-2">
        <ol className="flex min-w-0 items-center gap-1.5">
          <li>
            <Link to="/" className="rounded hover:text-foreground hover:underline">
              Home
            </Link>
          </li>
          {category && (
            <>
              <ChevronRight className="size-3.5 shrink-0" aria-hidden />
              <li className="shrink-0">
                <Link
                  to={`/c/${category.slug}`}
                  className="rounded hover:text-foreground hover:underline"
                >
                  {category.name}
                </Link>
              </li>
            </>
          )}
          <ChevronRight className="size-3.5 shrink-0" aria-hidden />
          <li aria-current="page" className="truncate font-semibold text-ink">
            {product.name}
          </li>
        </ol>
      </nav>

      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-10 lg:gap-14">
        {/* Keyed, so another product starts from its own first photo. */}
        <Gallery key={product.id} product={product} off={off} />

        <div className="grid content-start gap-4">
          <div className="grid gap-1.5">
            {category && (
              <Link
                to={`/c/${category.slug}`}
                className="flex w-fit items-center gap-0.5 rounded text-sm font-medium text-ink-2 hover:text-foreground focus-ring"
              >
                {category.name}
                <ChevronRight className="size-3.5" aria-hidden />
              </Link>
            )}
            <h1 className="font-sans text-2xl leading-tight font-bold tracking-normal text-ink md:text-[1.75rem]">
              {product.name}
            </h1>
            {variant && <p className="text-sm text-ink-3">Net Qty: {variant.label}</p>}
          </div>

          {variant && <PriceBlock price={variant.price} mrp={variant.mrp} />}

          {product.variants.length > 1 && (
            <fieldset className="grid gap-2">
              <legend className="mb-2 text-sm font-semibold">Choose a size</legend>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    aria-pressed={v.id === variant?.id}
                    onClick={() => setVariantId(v.id)}
                    className={cn(
                      "relative min-h-14 min-w-24 rounded-[10px] border px-3.5 py-2 text-left transition-colors focus-ring",
                      v.id === variant?.id
                        ? "border-add bg-add-soft"
                        : "border-hairline bg-card hover:border-add/50",
                    )}
                  >
                    <span className="block text-sm font-semibold">{v.label}</span>
                    <span className="tabular block text-xs text-muted-foreground">
                      {v.stock === 0 ? "Out of stock" : <Price price={v.price} size="sm" />}
                    </span>
                    {discountPercent(v.price, v.mrp) > 0 && v.stock > 0 && (
                      <span className="absolute -top-2 right-2 rounded-[4px] bg-tag px-1 text-[10px] leading-4 font-extrabold text-white">
                        {discountPercent(v.price, v.mrp)}% OFF
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <div ref={addRef} className="grid gap-2">
            <AddToCart product={product} variant={variant} size="lg" className="md:max-w-sm" />
            {variant && variant.stock > 0 && variant.stock <= 5 && (
              <p className="text-sm font-semibold text-offer">Only {variant.stock} left</p>
            )}
          </div>

          <TrustMarkers pay={pay} />

          {product.description && (
            <section aria-labelledby="about" className="grid gap-2">
              <h2 id="about" className="font-sans text-lg font-bold tracking-normal">
                About this product
              </h2>
              <p className="whitespace-pre-line text-[0.9375rem] leading-relaxed text-ink-2">
                {product.description}
              </p>
            </section>
          )}

          <DetailsTable
            title="Highlights"
            rows={[
              ["Category", category?.name],
              ["Net quantity", variant?.label],
              [
                "Sizes",
                product.variants.length > 1
                  ? product.variants.map((v) => v.label).join(", ")
                  : undefined,
              ],
            ]}
          />
          <DetailsTable
            title="Information"
            rows={[
              ["Sold by", settings.data?.shopName],
              [
                "Delivery",
                settings.data?.expressEnabled
                  ? "In the time slot you pick at checkout, or by Express"
                  : "In the time slot you pick at checkout",
              ],
              ["Payment", pay],
              ["Price", "Inclusive of all taxes"],
            ]}
          />
        </div>
      </div>

      {category && (
        <div className="mt-4">
          <CategoryRow
            category={category}
            title={`More from ${category.name}`}
            exclude={product.id}
          />
        </div>
      )}

      {variant && (
        <FloatingAdd
          show={addHidden}
          product={product}
          variant={variant}
          image={product.images[0]?.sm}
        />
      )}
    </Page>
  );
}
