import { MapPin, Minus, Plus, ShoppingCart, Trash2, TriangleAlert } from "lucide-react";
import { Link } from "react-router";
import type { CartLine, CartQuote } from "#shared";
import { formatPaise } from "#shared";
import { Page, PageHeader } from "@/components/page.tsx";
import { Price } from "@/components/price.tsx";
import { EmptyState, LoadError, Notice } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { cn } from "@/lib/utils.ts";
import { ProductImage } from "../catalog/ProductCard.tsx";
import { CategoryGrid } from "../home/CategoryGrid.tsx";
import { deliveryLocation, locationPrompt } from "../location/location.ts";
import { useLoggedIn } from "../queries.ts";
import { type CartItem, cart, MAX_QTY } from "./cart.ts";
import { blockerText, lineProblemText, useCartQuote } from "./cart-quote.ts";

export function CartPage() {
  const location = deliveryLocation.use();
  const { items, quote } = useCartQuote(location?.pincode);
  const loggedIn = useLoggedIn();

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
  const lines = data?.lines;
  const canOrder = Boolean(data?.canOrder) && !quote.isPlaceholderData;

  return (
    <Page className="pb-28 md:pb-6">
      <PageHeader
        title="Cart"
        back="/"
        subtitle={`${items.length} ${items.length === 1 ? "item" : "items"}`}
      />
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
            {items.map((item) => {
              const line = lines?.find((l) => l.variantId === item.variantId);
              return (
                <li key={item.variantId}>
                  <CartRow item={item} line={line} pincode={location?.pincode ?? ""} />
                </li>
              );
            })}
          </ul>
        </div>

        <aside className="grid gap-3 md:sticky md:top-20">
          <BillCard quote={data} loading={quote.isPending && Boolean(location)} />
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

function CartRow({
  item,
  line,
  pincode,
}: {
  item: CartItem;
  line: CartLine | undefined;
  pincode: string;
}) {
  const problem = line ? lineProblemText(line, pincode) : null;
  const price = line?.price ?? item.price;
  const mrp = line?.mrp ?? item.mrp;
  const max = Math.min(line?.stock ?? MAX_QTY, MAX_QTY);
  const blocked =
    line?.problem === "unavailable" ||
    line?.problem === "not_in_pincode" ||
    line?.problem === "out_of_stock";

  return (
    <div className="flex gap-3 p-3">
      <Link to={`/p/${item.slug}`} className="shrink-0" tabIndex={-1} aria-hidden>
        <ProductImage
          src={line?.image ?? item.image ?? undefined}
          alt=""
          className={cn("size-20 rounded-lg border", blocked && "opacity-50")}
        />
      </Link>
      <div className="grid min-w-0 flex-1 gap-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link to={`/p/${item.slug}`} className="line-clamp-2 font-semibold hover:underline">
              {line?.name ?? item.name}
            </Link>
            <p className="text-sm text-muted-foreground">
              {line?.variantLabel || item.variantLabel}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Remove ${item.name}`}
            onClick={() => cart.remove(item.variantId)}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
        {problem && (
          <p className="flex items-center gap-1.5 text-sm font-semibold text-destructive">
            <TriangleAlert className="size-4 shrink-0" aria-hidden />
            {problem}
          </p>
        )}
        <div className="mt-1 flex items-center justify-between gap-2">
          <Price price={price * item.qty} {...(mrp > price && { mrp: mrp * item.qty })} size="sm" />
          {blocked ? (
            <Button variant="outline" size="sm" onClick={() => cart.remove(item.variantId)}>
              Remove
            </Button>
          ) : line?.problem === "not_enough_stock" ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => cart.setQty(item.variantId, line.stock)}
            >
              Change to {line.stock}
            </Button>
          ) : (
            <QtyStepper
              qty={item.qty}
              max={max}
              name={item.name}
              onChange={(qty) => cart.setQty(item.variantId, qty)}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function QtyStepper({
  qty,
  max,
  name,
  onChange,
}: {
  qty: number;
  max: number;
  name: string;
  onChange: (qty: number) => void;
}) {
  // The same solid green control as on the product cards.
  return (
    <div className="flex h-9 w-[5.5rem] items-center justify-between rounded-[6px] bg-add text-white">
      <button
        type="button"
        aria-label={`Remove one ${name}`}
        onClick={() => onChange(qty - 1)}
        className="flex h-full w-7 items-center justify-center rounded-l-[6px] hover:bg-black/10 focus-ring"
      >
        <Minus className="size-3.5" aria-hidden />
      </button>
      <span className="tabular text-sm font-bold" aria-live="polite">
        {qty}
      </span>
      <button
        type="button"
        aria-label={`Add one more ${name}`}
        disabled={qty >= max}
        onClick={() => onChange(qty + 1)}
        className="flex h-full w-7 items-center justify-center rounded-r-[6px] hover:bg-black/10 focus-ring disabled:opacity-40"
      >
        <Plus className="size-3.5" aria-hidden />
      </button>
    </div>
  );
}

/** Items total, fees and the amount to pay. */
export function BillCard({
  quote,
  loading,
  title = "Bill",
}: {
  quote: CartQuote | undefined;
  loading: boolean;
  title?: string;
}) {
  return (
    <section aria-labelledby="bill" className="rounded-xl border bg-card p-4">
      <h2 id="bill" className="mb-3 text-base font-semibold">
        {title}
      </h2>
      {loading || !quote ? (
        <div className="grid gap-2">
          <Skeleton className="h-5" />
          <Skeleton className="h-5" />
          <Skeleton className="h-6" />
        </div>
      ) : (
        <dl className="tabular grid gap-2 text-sm">
          <BillRow label="Items total" value={quote.subtotal} />
          <BillRow label="Delivery fee" value={quote.deliveryFee} free />
          {quote.expressFee > 0 && <BillRow label="Express delivery" value={quote.expressFee} />}
          <div className="mt-1 flex justify-between border-t pt-3 text-base font-bold">
            <dt>To pay</dt>
            <dd>{formatPaise(quote.total)}</dd>
          </div>
          {savings(quote) > 0 && (
            <div className="-mx-1 mt-1 flex justify-between rounded-lg bg-add-soft px-3 py-2 font-semibold text-add">
              <dt>You save on MRP</dt>
              <dd>{formatPaise(savings(quote))}</dd>
            </div>
          )}
        </dl>
      )}
    </section>
  );
}

/** How much less than MRP the customer pays for the items they can order. */
const savings = (quote: CartQuote) =>
  quote.lines
    .filter((line) => !line.problem)
    .reduce((sum, line) => sum + Math.max(0, line.mrp - line.price) * line.qty, 0);

function BillRow({ label, value, free }: { label: string; value: number; free?: boolean }) {
  return (
    <div className="flex justify-between">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn(free && value === 0 && "font-semibold text-primary")}>
        {free && value === 0 ? "Free" : formatPaise(value)}
      </dd>
    </div>
  );
}
