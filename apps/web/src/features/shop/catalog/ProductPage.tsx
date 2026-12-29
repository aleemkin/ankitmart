import { ChevronRight } from "lucide-react";
import { useCallback, useState } from "react";
import { Link, useLocation, useParams } from "react-router";
import { Page, TabTitle } from "@/components/page.tsx";
import { QueryState } from "@/components/states.tsx";
import { discountPercent } from "@/lib/format.ts";
import { useCartTotals } from "../cart/cart.ts";
import { useSlotsOn } from "../cart/queries.ts";
import { CategoryRow } from "../home/HomePage.tsx";
import { CartBar } from "../layout/BottomBars.tsx";
import { payBy } from "../payment-methods.ts";
import { useSettings } from "../queries.ts";
import { AddToCart } from "./AddToCart.tsx";
import { firstSize } from "./first-size.ts";
import { FloatingAdd } from "./product/FloatingAdd.tsx";
import { Gallery } from "./product/Gallery.tsx";
import { PriceBlock } from "./product/PriceBlock.tsx";
import { DetailsTable, TrustMarkers } from "./product/ProductDetails.tsx";
import { SizePicker } from "./product/SizePicker.tsx";
import { Unavailable } from "./product/Unavailable.tsx";
import { useCategories, useProduct } from "./queries.ts";

export function ProductPage() {
  const { slug = "" } = useParams();
  const query = useProduct(slug);
  const categories = useCategories();
  const settings = useSettings();
  const slotsOn = useSlotsOn();
  const { count } = useCartTotals();
  // The size shown on the card or cart line that was tapped.
  const tapped = (useLocation().state as { variantId?: string } | null)?.variantId;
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
    return <Unavailable slug={slug} mistyped={query.error.status === 400} />;
  }
  if (!query.data) return <QueryState query={query} />;

  const product = query.data;
  const variant =
    product.variants.find((v) => v.id === variantId) ??
    product.variants.find((v) => v.id === tapped) ??
    firstSize(product.variants);
  // Kept from here on, so that taking it out of the cart doesn't switch to another size.
  if (variant && variant.id !== variantId) setVariantId(variant.id);
  const category = categories.data?.items.find((c) => c.id === product.categoryId);
  const off = variant ? discountPercent(variant.price, variant.mrp) : 0;
  const pay = settings.data ? payBy(settings.data) : "";
  const express = settings.data?.expressEnabled ?? false;

  return (
    <Page className="grid gap-5 pt-4">
      <TabTitle name={product.name} />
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
            <SizePicker variants={product.variants} value={variant?.id} onChange={setVariantId} />
          )}

          <div ref={addRef} className="grid gap-2">
            <AddToCart product={product} variant={variant} size="lg" className="md:max-w-sm" />
            {variant && variant.stock > 0 && variant.stock <= 5 && (
              <p className="text-sm font-semibold text-offer">Only {variant.stock} left</p>
            )}
          </div>

          <TrustMarkers pay={pay} slots={slotsOn} express={express} />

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
                slotsOn
                  ? `In the time slot you pick at checkout${express ? ", or by Express" : ""}`
                  : express
                    ? "By Express"
                    : undefined,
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

      {/* Phones: one bar at the bottom, the cart's or the one to add with. */}
      {count > 0 && !addHidden && <CartBar />}
      {variant && (
        <FloatingAdd
          show={addHidden}
          product={product}
          variant={variant}
          image={product.images[0]?.sm}
          inCart={count}
        />
      )}
    </Page>
  );
}
