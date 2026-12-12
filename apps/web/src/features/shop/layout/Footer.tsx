import { ShoppingBasket, Truck, Wallet, Zap } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { formatPaise } from "#shared";
import { Brand } from "@/components/brand.tsx";
import { cn } from "@/lib/utils.ts";
import { useCategories } from "../catalog/queries.ts";
import { useSettings } from "../queries.ts";

/** The shop's footer: categories, account links and the ordering terms from Settings. */
export function Footer({
  hideOnPhones,
  roomForCartBar,
}: {
  hideOnPhones: boolean;
  roomForCartBar: boolean;
}) {
  const categories = useCategories().data?.items ?? [];
  const settings = useSettings().data;
  const pay =
    settings && [settings.upiEnabled && "UPI", settings.codEnabled && "cash"].filter(Boolean);

  return (
    <footer
      className={cn(
        "mt-12 mb-[4.25rem] border-t bg-card md:mb-0",
        hideOnPhones && "max-md:hidden",
        roomForCartBar && "max-md:pb-16",
      )}
    >
      <div className="mx-auto grid max-w-6xl gap-8 px-4 pt-10 pb-8 sm:grid-cols-2 lg:grid-cols-[1.4fr_1.6fr_1fr_1fr] lg:gap-10">
        <div className="grid content-start gap-3">
          <Brand tone="dark" markClassName="h-9" />
          <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
            Grocery and daily essentials, from our shop to your door.
          </p>
        </div>

        <FooterColumn title="Categories">
          <ul className="grid grid-cols-2 gap-x-6">
            {categories.map((c) => (
              <li key={c.id}>
                <FooterLink to={`/c/${c.slug}`}>{c.name}</FooterLink>
              </li>
            ))}
          </ul>
        </FooterColumn>

        <FooterColumn title="Your account">
          <ul>
            <li>
              <FooterLink to="/orders">Your orders</FooterLink>
            </li>
            <li>
              <FooterLink to="/account">Account and addresses</FooterLink>
            </li>
            <li>
              <FooterLink to="/cart">Cart</FooterLink>
            </li>
            <li>
              <FooterLink to="/privacy">Privacy</FooterLink>
            </li>
            <li>
              <FooterLink to="/account/delete">Delete account</FooterLink>
            </li>
          </ul>
        </FooterColumn>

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

function FooterLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="inline-flex min-h-8 items-center rounded text-sm text-ink-2 underline-offset-4 hover:text-foreground hover:underline focus-ring"
    >
      {children}
    </Link>
  );
}
