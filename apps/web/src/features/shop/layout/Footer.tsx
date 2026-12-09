import { ShoppingBasket, Truck, Wallet, Zap } from "lucide-react";
import type { ReactNode } from "react";
import { formatPaise } from "#shared";
import { Brand } from "@/components/brand.tsx";
import { useSettings } from "../queries.ts";

/** The shop's footer: the ordering terms from Settings. */
export function Footer() {
  const settings = useSettings().data;
  const pay =
    settings && [settings.upiEnabled && "UPI", settings.codEnabled && "cash"].filter(Boolean);

  return (
    <footer className="mt-12 border-t bg-card">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 pt-10 pb-8 sm:grid-cols-2 lg:gap-10">
        <div className="grid content-start gap-3">
          <Brand tone="dark" markClassName="h-9" />
          <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
            Grocery and daily essentials, from our shop to your door.
          </p>
        </div>

        {settings && (
          <FooterColumn title="Ordering">
            <ul className="grid gap-2.5 py-1 text-sm text-ink-2">
              <li className="flex items-center gap-2">
                <Truck className="size-4 shrink-0 text-add" aria-hidden />
                {settings.deliveryFee > 0
                  ? `Delivery ${formatPaise(settings.deliveryFee)}`
                  : "Free delivery"}
              </li>
              {settings.minOrderValue > 0 && (
                <li className="flex items-center gap-2">
                  <ShoppingBasket className="size-4 shrink-0 text-add" aria-hidden />
                  Minimum order {formatPaise(settings.minOrderValue)}
                </li>
              )}
              {settings.expressEnabled && (
                <li className="flex items-center gap-2">
                  <Zap className="size-4 shrink-0 text-add" aria-hidden />
                  Express +{formatPaise(settings.expressFee)}
                </li>
              )}
              {pay && pay.length > 0 && (
                <li className="flex items-center gap-2">
                  <Wallet className="size-4 shrink-0 text-add" aria-hidden />
                  Pay by {pay.join(" or ")}
                </li>
              )}
            </ul>
          </FooterColumn>
        )}
      </div>
      <div className="border-t bg-[#faf8f4]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-4 text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} Ankitmart</p>
          <p>All prices include taxes.</p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <nav aria-label={title} className="grid content-start gap-2">
      <h2 className="font-sans text-sm font-bold tracking-normal text-ink">{title}</h2>
      {children}
    </nav>
  );
}
