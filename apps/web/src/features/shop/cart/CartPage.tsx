import { MapPin, ShoppingCart, TriangleAlert } from "lucide-react";
import { Link } from "react-router";
import { formatPaise } from "#shared";
import { Page, PageHeader } from "@/components/page.tsx";
import { EmptyState, LoadError, Notice } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { plural } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";
import { CategoryGrid } from "../home/CategoryGrid.tsx";
import { deliveryLocation, locationPrompt } from "../location/location.ts";
import { useLoggedIn } from "../queries.ts";
import { BillCard } from "./BillCard.tsx";
import { CartRow } from "./CartRow.tsx";
import { useCartTotals } from "./cart.ts";
import { blockerText, useCartQuote } from "./cart-quote.ts";

export function CartPage() {
  const location = deliveryLocation.use();
  const { items, quote } = useCartQuote(location?.pincode);
  const loggedIn = useLoggedIn();
  const { count } = useCartTotals();

  if (items.length === 0) {
    return (
      <Page>
        <EmptyState
          pageTitle
          icon={ShoppingCart}
          art="empty-cart"
          title="Your cart is empty"
          action={
            <Button asChild>
              <Link to="/">Start shopping</Link>
            </Button>
          }
        >
          Add groceries and daily needs, and we'll bring them to your door.
        </EmptyState>
        <section aria-labelledby="cart-browse" className="grid gap-3 border-t pt-6">
          <h2 id="cart-browse" className="text-base font-semibold">
            Shop by category
          </h2>
          <CategoryGrid />
        </section>
      </Page>
    );
  }

  const data = quote.data;
  const canOrder = Boolean(data?.canOrder) && !quote.isPlaceholderData;

  return (
    <Page className="pb-28 md:pb-6">
      <PageHeader title="Cart" back="/" subtitle={plural(count, "item")} />
      <div className="grid gap-6 md:grid-cols-[1fr_22rem] md:items-start">
        <div className="grid gap-3">
          {!location && (
            <Notice icon={MapPin}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>Set your pincode to see prices and stock for your area.</span>
                <Button size="sm" onClick={() => locationPrompt.open()}>
                  Set pincode
                </Button>
              </div>
            </Notice>
          )}
          {data &&
            location &&
            data.blockers.map((blocker) => (
              <Notice key={blocker} tone="warning" icon={TriangleAlert}>
                {blockerText(blocker, data, location.pincode)}
              </Notice>
            ))}
          {quote.isError && <LoadError error={quote.error} onRetry={() => void quote.refetch()} />}

          <ul className="divide-y overflow-hidden rounded-xl border bg-card">
            {items.map((item) => (
              <li key={item.variantId}>
                <CartRow
                  item={item}
                  line={data?.lines.find((line) => line.variantId === item.variantId)}
                  pincode={location?.pincode ?? ""}
                />
              </li>
            ))}
          </ul>
        </div>

        <aside className="grid gap-3 md:sticky md:top-20">
          <BillCard quote={data} />
          <div className="hidden md:block">
            <CheckoutButton canOrder={canOrder} loggedIn={loggedIn} />
          </div>
        </aside>
      </div>

      {/* Phones: the total and Checkout stay in reach at the bottom of the screen. */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:hidden">
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">Total</p>
            <p className="tabular text-lg font-bold">{data ? formatPaise(data.total) : "…"}</p>
          </div>
          <CheckoutButton canOrder={canOrder} loggedIn={loggedIn} className="flex-1" />
        </div>
      </div>
    </Page>
  );
}

function CheckoutButton({
  canOrder,
  loggedIn,
  className,
}: {
  canOrder: boolean;
  loggedIn: boolean;
  className?: string;
}) {
  if (!canOrder) {
    return (
      <Button size="lg" disabled className={cn("w-full", className)}>
        Checkout
      </Button>
    );
  }
  return (
    <Button size="lg" asChild className={cn("w-full", className)}>
      <Link to={loggedIn ? "/checkout" : "/login?next=/checkout"}>
        {loggedIn ? "Checkout" : "Log in to checkout"}
      </Link>
    </Button>
  );
}
