import { Trash2, TriangleAlert } from "lucide-react";
import { Link } from "react-router";
import type { CartLine } from "#shared";
import { Price } from "@/components/price.tsx";
import { ProductImage } from "@/components/product-image.tsx";
import { Button } from "@/components/ui/button.tsx";
import { cn } from "@/lib/utils.ts";
import { QtyStepper } from "../catalog/QtyStepper.tsx";
import { type CartItem, cart, MAX_QTY } from "./cart.ts";
import { lineProblem, lineProblemText } from "./cart-quote.ts";

/** One cart line. `line` is what the API says about it now: its price, stock and any problem. */
export function CartRow({
  item,
  line,
  pincode,
}: {
  item: CartItem;
  line: CartLine | undefined;
  pincode: string;
}) {
  const problem = line ? lineProblem(line, item.qty) : null;
  const price = line?.price ?? item.price;
  const mrp = line?.mrp ?? item.mrp;
  // With only some in stock, the customer can still order fewer. Any other problem blocks it.
  const tooMany = problem === "not_enough_stock";
  const blocked = problem !== null && !tooMany;
  // The product page then starts with this size.
  const link = { to: `/p/${item.slug}`, state: { variantId: item.variantId } };

  return (
    <div className="flex gap-3 p-3">
      <Link {...link} className="shrink-0" tabIndex={-1} aria-hidden>
        <ProductImage
          src={line?.image ?? item.image ?? undefined}
          alt=""
          className={cn("size-20 rounded-lg border", blocked && "opacity-50")}
        />
      </Link>
      <div className="grid min-w-0 flex-1 gap-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link {...link} className="line-clamp-2 font-semibold hover:underline">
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
        {line && problem && (
          <p className="flex items-center gap-1.5 text-sm font-semibold text-destructive">
            <TriangleAlert className="size-4 shrink-0" aria-hidden />
            {lineProblemText(line, item.qty, pincode)}
          </p>
        )}
        <div className="mt-1 flex items-center justify-between gap-2">
          {problem ? (
            <span className="text-sm text-muted-foreground">
              {tooMany && "Not in the bill yet"}
            </span>
          ) : (
            <Price
              price={price * item.qty}
              {...(mrp > price && { mrp: mrp * item.qty })}
              size="sm"
            />
          )}
          {blocked ? (
            <Button variant="outline" size="sm" onClick={() => cart.remove(item.variantId)}>
              Remove
            </Button>
          ) : tooMany && line ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => cart.setQty(item.variantId, line.stock)}
            >
              Change to {line.stock}
            </Button>
          ) : (
            <QtyStepper
              variantId={item.variantId}
              qty={item.qty}
              max={line?.stock ?? MAX_QTY}
              name={item.name}
              size="cart"
            />
          )}
        </div>
      </div>
    </div>
  );
}
