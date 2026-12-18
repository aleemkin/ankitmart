import type { ReactNode } from "react";
import { formatPaise } from "#shared";

/** Items total, fees and the total, for a cart or an order. `children` adds rows below the total. */
export function Bill({
  amounts,
  totalLabel = "Total",
  children,
}: {
  amounts: { subtotal: number; deliveryFee: number; expressFee: number; total: number };
  totalLabel?: string;
  children?: ReactNode;
}) {
  return (
    <dl className="tabular grid gap-2 text-sm">
      <BillRow label="Items total">{formatPaise(amounts.subtotal)}</BillRow>
      <BillRow label="Delivery fee">
        {amounts.deliveryFee === 0 ? (
          <span className="font-semibold text-primary">Free</span>
        ) : (
          formatPaise(amounts.deliveryFee)
        )}
      </BillRow>
      {amounts.expressFee > 0 && (
        <BillRow label="Express delivery">{formatPaise(amounts.expressFee)}</BillRow>
      )}
      <div className="mt-1 flex justify-between border-t pt-3 text-base font-bold">
        <dt>{totalLabel}</dt>
        <dd>{formatPaise(amounts.total)}</dd>
      </div>
      {children}
    </dl>
  );
}

export function BillRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}
