import { CalendarClock, type LucideIcon, PackageCheck, Wallet } from "lucide-react";

/** A row of small promises under the Add button, each an icon in a soft circle over a short line. */
export function TrustMarkers({ items }: { items: { icon: LucideIcon; text: string }[] }) {
  return (
    <ul className="grid grid-cols-3 gap-2 border-y border-hairline py-3">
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

/** What every order gets, worded from the shop's settings so it never promises what's off. */
export function promises(settings: { codEnabled: boolean; upiEnabled: boolean } | undefined) {
  const pay = [settings?.upiEnabled && "UPI", settings?.codEnabled && "cash on delivery"].filter(
    Boolean,
  );
  return [
    { icon: CalendarClock, text: "Choose a delivery time" },
    { icon: Wallet, text: pay.length ? `Pay by ${pay.join(" or ")}` : "Pay your way" },
    { icon: PackageCheck, text: "See each step of your order" },
  ];
}
