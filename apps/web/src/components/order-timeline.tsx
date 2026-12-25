import { Check, X } from "lucide-react";
import type { Order } from "#shared";
import { formatDateTime } from "@/lib/format.ts";
import { ORDER_STATUS_LABEL, ORDER_STEPS } from "@/lib/labels.ts";
import { cn } from "@/lib/utils.ts";

/** Placed → Confirmed → Packed → Out for delivery → Delivered, with when each happened. */
export function OrderTimeline({ order }: { order: Order }) {
  const at = new Map(order.statusHistory.map((change) => [change.status, change.at]));
  const cancelled = order.status === "cancelled";
  const reached = cancelled
    ? ORDER_STEPS.filter((step) => at.has(step))
    : ORDER_STEPS.slice(0, ORDER_STEPS.indexOf(order.status) + 1);
  const steps = cancelled ? [...reached, "cancelled" as const] : ORDER_STEPS;

  return (
    <ol className="grid gap-0">
      {steps.map((step, index) => {
        const done = cancelled || reached.includes(step);
        const isCancel = step === "cancelled";
        const current = !cancelled && step === order.status;
        const time = at.get(step);
        const next = steps[index + 1];
        const nextDone = next !== undefined && (cancelled || reached.includes(next));
        return (
          <li key={step} className="relative flex gap-3 pb-5 last:pb-0">
            {index < steps.length - 1 && (
              <span
                aria-hidden
                className={cn(
                  "absolute top-7 bottom-1 left-[13px] w-0.5",
                  nextDone ? "bg-primary" : "bg-border",
                )}
              />
            )}
            <span
              aria-hidden
              className={cn(
                "relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full border-2",
                isCancel
                  ? "border-destructive bg-destructive text-white"
                  : done
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card",
                current && "ring-4 ring-secondary",
              )}
            >
              {isCancel ? <X className="size-4" /> : done ? <Check className="size-4" /> : null}
            </span>
            <div className="pt-0.5">
              <p className={cn("font-semibold", !done && "text-muted-foreground")}>
                {ORDER_STATUS_LABEL[step]}
                {current && <span className="sr-only"> (current)</span>}
              </p>
              {time && <p className="text-sm text-muted-foreground">{formatDateTime(time)}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
