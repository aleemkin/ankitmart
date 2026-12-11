import { CheckCircle2, CircleDot, PackageCheck, Truck, XCircle } from "lucide-react";
import type { OrderStatus } from "#shared";
import { ORDER_STATUS_LABEL } from "@/lib/labels.ts";
import { cn } from "@/lib/utils.ts";

const STYLE: Record<OrderStatus, { className: string; icon: typeof CircleDot }> = {
  placed: { className: "bg-muted text-foreground", icon: CircleDot },
  confirmed: { className: "bg-secondary text-secondary-foreground", icon: CircleDot },
  packed: { className: "bg-secondary text-secondary-foreground", icon: PackageCheck },
  out_for_delivery: { className: "bg-warning text-warning-foreground", icon: Truck },
  delivered: { className: "bg-primary text-primary-foreground", icon: CheckCircle2 },
  cancelled: { className: "bg-destructive/10 text-destructive", icon: XCircle },
};

/** The order's status as an icon and words, never colour alone. */
export function StatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  const { className: tone, icon: Icon } = STYLE[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold",
        tone,
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {ORDER_STATUS_LABEL[status]}
    </span>
  );
}
