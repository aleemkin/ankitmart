import { formatPaise } from "#shared";

/** The price in a green tag, then MRP struck through and the saving, as grocery apps show it. */
export function PriceBlock({ price, mrp }: { price: number; mrp: number }) {
  const saving = mrp - price;
  return (
    <div className="tabular grid gap-1.5">
      <span className="w-fit rounded-[8px] bg-add px-2.5 py-1 text-2xl leading-none font-extrabold text-white">
        {formatPaise(price)}
      </span>
      <p className="flex flex-wrap items-baseline gap-x-1.5 text-sm text-ink-2">
        {saving > 0 && (
          <>
            <span>MRP</span>
            <span className="line-through">{formatPaise(mrp)}</span>
          </>
        )}
        <span className="text-ink-3">(incl. of all taxes)</span>
        {saving > 0 && <span className="font-bold text-add">{formatPaise(saving)} OFF</span>}
      </p>
    </div>
  );
}
