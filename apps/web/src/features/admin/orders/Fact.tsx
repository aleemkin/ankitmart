import {
  CheckCircle2,
  CircleDot,
  type LucideIcon,
  PackageCheck,
  Truck,
  XCircle,
} from "lucide-react";
import type { ReactNode } from "react";
import type { OrderStatus } from "#shared";
import { ORDER_STATUS_LABEL } from "@/lib/labels.ts";

/**
 * A fact about an order: a small icon and plain words. They're all alike, as in the app's admin
 * mode, so that a list of orders stays calm to read; the words say what matters, such as "Overdue".
 */
export function Fact({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <p className="tabular flex items-start gap-2 text-sm text-muted-foreground">
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span className="min-w-0">{children}</span>
    </p>
  );
}

const STATUS_ICON: Record<OrderStatus, LucideIcon> = {
  placed: CircleDot,
  confirmed: CircleDot,
  packed: PackageCheck,
  out_for_delivery: Truck,
  delivered: CheckCircle2,
  cancelled: XCircle,
};

export function StatusFact({ status }: { status: OrderStatus }) {
  return <Fact icon={STATUS_ICON[status]}>{ORDER_STATUS_LABEL[status]}</Fact>;
}
