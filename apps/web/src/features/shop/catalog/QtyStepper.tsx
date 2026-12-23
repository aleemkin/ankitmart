import { Minus, Plus } from "lucide-react";
import { toast } from "sonner";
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
    box: "h-10 w-[6.5rem] rounded-[6px] bg-add text-sm text-white",
    button: "w-9",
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
    "flex h-full shrink-0 items-center justify-center transition-colors hover:bg-black/10 focus-visible:ring-[3px] focus-visible:ring-white/60 focus-visible:outline-none aria-disabled:opacity-40",
    button,
  );
  const atLimit = qty >= Math.min(max, MAX_QTY);
  const addOne = () => {
    if (!atLimit) return cart.setQty(variantId, qty + 1);
    toast.info(
      max < MAX_QTY ? `Only ${max} available` : `You can order up to ${MAX_QTY} of one item`,
      // One id, so tapping again doesn't stack the same message.
      { id: "qty-limit" },
    );
  };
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
        // Not `disabled`: a tap at the limit says why it can't go up.
        aria-disabled={atLimit}
        onClick={addOne}
        className={cn(step, "rounded-r-[inherit]")}
      >
        <Plus className={icon} aria-hidden />
      </button>
    </div>
  );
}
