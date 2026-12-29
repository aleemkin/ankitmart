import type { CartQuote } from "#shared";
import { formatPaise } from "#shared";
import { Bill } from "@/components/bill.tsx";
import { Panel } from "@/components/page.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { cn } from "@/lib/utils.ts";
import { nothingToOrder } from "./cart-quote.ts";

/** What the cart costs, or grey lines until the API has priced it. */
export function BillCard({
  quote,
  updating = false,
}: {
  quote: CartQuote | undefined;
  /** The amounts are for the cart before the last change, so they're shown faded. */
  updating?: boolean;
}) {
  // How much less than MRP the customer pays for the items they can order.
  const saved = (quote?.lines ?? [])
    .filter((line) => !line.problem)
    .reduce((sum, line) => sum + Math.max(0, line.mrp - line.price) * line.qty, 0);
  return (
    <Panel title="Bill">
      {quote ? (
        <div aria-busy={updating} className={cn("transition-opacity", updating && "opacity-45")}>
          {nothingToOrder(quote) ? (
            <p className="text-sm">Nothing in your cart can be ordered yet.</p>
          ) : (
            <Bill amounts={quote} totalLabel="To pay">
              {saved > 0 && (
                <div className="-mx-1 mt-1 flex justify-between rounded-lg bg-add-soft px-3 py-2 font-semibold text-add">
                  <dt>You save on MRP</dt>
                  <dd>{formatPaise(saved)}</dd>
                </div>
              )}
            </Bill>
          )}
        </div>
      ) : (
        <div className="grid gap-2">
          <Skeleton className="h-5" />
          <Skeleton className="h-5" />
          <Skeleton className="h-6" />
        </div>
      )}
    </Panel>
  );
}
