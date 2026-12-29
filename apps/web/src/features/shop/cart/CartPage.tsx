import { MapPin, ShoppingCart, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { formatPaise } from "#shared";
import { Page, PageHeader } from "@/components/page.tsx";
import { EmptyState, LoadError, Notice } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { plural } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";
import { UnansweredOrder } from "../checkout/UnansweredOrder.tsx";
import { CategoryGrid } from "../home/CategoryGrid.tsx";
import { deliveryLocation, locationPrompt } from "../location/location.ts";
import { useLoggedIn } from "../queries.ts";
import { BillCard } from "./BillCard.tsx";
import { CartRow } from "./CartRow.tsx";
import { useCartTotals } from "./cart.ts";
import { blockerText, lineProblem, nothingToOrder, useCartQuote } from "./cart-quote.ts";

export function CartPage() {
  const location = deliveryLocation.use();
  const { items, quote } = useCartQuote(location?.pincode);
  const loggedIn = useLoggedIn();
  const { count } = useCartTotals();

  if (items.length === 0) {
    return (
      <Page>
        <UnansweredOrder />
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
  // The prices shown are for the cart before the last change.
  const updating = quote.isPlaceholderData;
  const canOrder = Boolean(data?.canOrder) && !updating;
  const lineOf = (variantId: string) => data?.lines.find((line) => line.variantId === variantId);
  const problems = items.filter((item) => {
    const line = lineOf(item.variantId);
    return line && lineProblem(line, item.qty);
  });
  const blockers = (location && data ? data.blockers : []).filter(
    (blocker) => blocker !== "items_need_attention" || problems.length > 0,
  );

  // Why Checkout is off, for the button: the notices are at the top of what may be a long cart.
  const [first] = blockers;
  let reason: ReactNode = null;
  if (first === "items_need_attention") {
    const show = () =>
      document.getElementById(rowId(problems[0]?.variantId))?.scrollIntoView({ block: "center" });
    reason = (
      <>
        {plural(problems.length, "item")} can't be ordered.{" "}
        <button
          type="button"
          onClick={show}
          className="-my-3 rounded px-2 py-3 font-bold text-add underline focus-ring"
        >
          Show
        </button>
      </>
    );
  } else if (first && data && location) reason = blockerText(first, data, location.pincode);
  else if (!canOrder && quote.isError) reason = quote.error.message;
  const why = reason && <p className="mb-2 text-sm font-medium">{reason}</p>;

  return (
    <Page className="pb-28 md:pb-6">
      <PageHeader title="Cart" back="/" subtitle={plural(count, "item")} />
      <UnansweredOrder className="mb-4" />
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
            blockers.map((blocker) => (
              <Notice key={blocker} tone="warning" icon={TriangleAlert}>
                {blockerText(blocker, data, location.pincode)}
              </Notice>
            ))}
          {quote.isError && <LoadError error={quote.error} onRetry={() => void quote.refetch()} />}

          <ul className="divide-y overflow-hidden rounded-xl border bg-card">
            {items.map((item) => (
              <li key={item.variantId} id={rowId(item.variantId)}>
                <CartRow
                  item={item}
                  line={lineOf(item.variantId)}
                  pincode={location?.pincode ?? ""}
                />
              </li>
            ))}
          </ul>
        </div>

        <aside className="grid gap-3 md:sticky md:top-20">
          <BillCard quote={data} updating={updating} />
          <div className="hidden md:block">
            {why}
            <CheckoutButton canOrder={canOrder} loggedIn={loggedIn} />
          </div>
        </aside>
      </div>

      {/* Phones: the total and Checkout stay in reach at the bottom of the screen. */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:hidden">
        <div role="status">{why}</div>
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">Total</p>
            <p className="tabular text-lg font-bold">
              {!data || updating ? "…" : nothingToOrder(data) ? "–" : formatPaise(data.total)}
            </p>
          </div>
          <CheckoutButton canOrder={canOrder} loggedIn={loggedIn} className="flex-1" />
        </div>
      </div>
    </Page>
  );
}

const rowId = (variantId: string | undefined) => `cart-${variantId}`;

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
