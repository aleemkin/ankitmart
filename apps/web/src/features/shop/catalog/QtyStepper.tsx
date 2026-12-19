import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils.ts";
import { cart, MAX_QTY } from "../cart/cart.ts";

const SIZE = {
  /** On product cards. */
  sm: {
    box: "h-8 w-[66px] rounded-[6px] bg-add text-[0.8125rem] text-white",
    button: "w-[1.375rem]",
    icon: "size-3.5",
  },
  /** On cart lines. */
  cart: {
    box: "h-9 w-[5.5rem] rounded-[6px] bg-add text-sm text-white",
    button: "w-7",
    icon: "size-3.5",
  },
  md: {
    box: "h-10 w-full rounded-2xl bg-primary text-primary-foreground",
    button: "w-11",
    icon: "size-4",
  },
  /** On the product page. */
  lg: {
    box: "h-12 w-full rounded-2xl bg-primary text-primary-foreground",
    button: "w-11",
    icon: "size-4",
  },
};
type StepperSize = keyof typeof SIZE;

/** − 2 +, for something in the cart. Going below 1 takes it out. */
export function QtyStepper({
  variantId,
  qty,
  max,
  name,
  size,
  className,
}: {
  variantId: string;
  qty: number;
  max: number;
  name: string;
  size: StepperSize;
  className?: string | undefined;
}) {
  const { box, button, icon } = SIZE[size];
  const step = cn(
    "flex h-full shrink-0 items-center justify-center transition-colors hover:bg-black/10 focus-visible:ring-[3px] focus-visible:ring-white/60 focus-visible:outline-none disabled:opacity-40",
    button,
  );
  return (
    <div className={cn("flex items-center justify-between", box, className)}>
      <button
        type="button"
        aria-label={`Remove one ${name}`}
        onClick={() => cart.setQty(variantId, qty - 1)}
        className={cn(step, "rounded-l-[inherit]")}
      >
        <Minus className={icon} aria-hidden />
      </button>
      <span className="tabular font-bold" aria-live="polite">
        {qty}
        <span className="sr-only"> {name} in cart</span>
      </span>
      <button
        type="button"
        aria-label={`Add one more ${name}`}
        disabled={qty >= Math.min(max, MAX_QTY)}
        onClick={() => cart.setQty(variantId, qty + 1)}
        className={cn(step, "rounded-r-[inherit]")}
      >
        <Plus className={icon} aria-hidden />
      </button>
    </div>
  );
}
