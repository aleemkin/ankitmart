import { CalendarClock, PackageCheck, Wallet, Zap } from "lucide-react";

/** What every order gets, under the Add button: each an icon in a soft circle over a short line. */
export function TrustMarkers({
  pay,
  slots,
  express,
}: {
  pay: string;
  /** Which ways of delivery are on. */
  slots: boolean;
  express: boolean;
}) {
  const items = [
    ...(slots
      ? [{ icon: CalendarClock, text: "Choose a delivery time" }]
      : express
        ? [{ icon: Zap, text: "Express delivery" }]
        : []),
    { icon: Wallet, text: pay ? `Pay by ${pay}` : "Pay your way" },
    { icon: PackageCheck, text: "See each step of your order" },
  ];
  return (
    <ul className="grid auto-cols-fr grid-flow-col gap-2 border-y border-hairline py-3">
      {items.map((item) => (
        <li key={item.text} className="flex flex-col items-center gap-1.5 text-center">
          <span className="flex size-10 items-center justify-center rounded-full bg-add-soft text-add">
            <item.icon className="size-5" aria-hidden />
          </span>
          <span className="text-xs leading-snug font-semibold text-ink-2">{item.text}</span>
        </li>
      ))}
    </ul>
  );
}

/** A two-column list of facts; rows without a value are left out. */
export function DetailsTable({
  title,
  rows,
}: {
  title: string;
  rows: [string, string | undefined][];
}) {
  const shown = rows.filter((row): row is [string, string] => Boolean(row[1]));
  if (shown.length === 0) return null;
  return (
    <section aria-label={title} className="grid gap-2">
      <h2 className="font-sans text-lg font-bold tracking-normal">{title}</h2>
      <dl className="grid overflow-hidden rounded-xl border border-hairline bg-card text-sm">
        {shown.map(([key, value]) => (
          <div
            key={key}
            className="grid grid-cols-2 gap-3 border-b border-hairline px-4 py-2.5 last:border-b-0"
          >
            <dt className="text-ink-3">{key}</dt>
            <dd className="text-ink">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
