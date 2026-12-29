import { CalendarClock, MapPinned, ShoppingBag, Truck, Wallet, Zap } from "lucide-react";
import { formatPaise } from "#shared";
import { deliveryFeeText } from "@/lib/format.ts";
import { useSlotsOn } from "../cart/queries.ts";
import { payBy } from "../payment-methods.ts";
import { useSettings } from "../queries.ts";

/**
 * A strip of the shop's real terms that slowly scrolls sideways: delivery fee, Express,
 * payment, slots, tracking and minimum order, all from the shop's settings. It pauses under
 * the mouse, and stands still (and can be swiped) for people who ask for less motion.
 */
export function ShopTicker() {
  const settings = useSettings();
  const slotsOn = useSlotsOn();
  const s = settings.data;
  if (!s) return <div className="h-12" />;
  const pay = payBy(s);
  const items = [
    { icon: Truck, text: deliveryFeeText(s.deliveryFee) },
    s.expressEnabled && {
      icon: Zap,
      text:
        s.expressFee > 0 ? `Express delivery +${formatPaise(s.expressFee)}` : "Express delivery",
    },
    pay && { icon: Wallet, text: `Pay by ${pay}` },
    slotsOn && { icon: CalendarClock, text: "Pick your delivery slot" },
    { icon: MapPinned, text: "See each step of your order" },
    s.minOrderValue > 0 && {
      icon: ShoppingBag,
      text: `Minimum order ${formatPaise(s.minOrderValue)}`,
    },
  ].filter((i): i is { icon: typeof Truck; text: string } => Boolean(i));

  const list = (copy: boolean) => (
    <ul aria-hidden={copy || undefined} className="flex shrink-0 items-center">
      {items.map((item) => (
        <li
          key={item.text}
          className="flex shrink-0 items-center gap-2 pr-8 text-sm font-semibold whitespace-nowrap text-secondary-foreground"
        >
          <span className="flex size-7 items-center justify-center rounded-full bg-white">
            <item.icon className="size-4" aria-hidden />
          </span>
          {item.text}
          <span aria-hidden className="ml-6 size-1.5 rounded-full bg-secondary-foreground/30" />
        </li>
      ))}
    </ul>
  );

  return (
    <section
      aria-label="Delivery and payment"
      className="ticker -mx-4 bg-secondary py-2.5 md:mx-0 md:rounded-xl"
    >
      <div className="ticker-track flex w-max">
        {list(false)}
        {list(true)}
      </div>
    </section>
  );
}
