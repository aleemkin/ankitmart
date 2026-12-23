import { ShoppingBasket, Truck, Wallet, Zap } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { formatPaise } from "#shared";
import { Brand } from "@/components/brand.tsx";
import { deliveryFeeText } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";
import { CallShop } from "../CallShop.tsx";
import { useCategories } from "../catalog/queries.ts";
import { payBy } from "../payment-methods.ts";
import { useSettings } from "../queries.ts";

/**
 * The shop's footer: categories, account links and the ordering terms from Settings.
 * Phones get their own short version (PhoneFooter): the name, the call button and the privacy
 * link, since the header's profile icon leads to Account and Your orders.
 */
export function Footer({
  hideOnPhones,
  roomForCartBar,
}: {
  hideOnPhones: boolean;
  roomForCartBar: boolean;
}) {
  const categories = useCategories().data?.items ?? [];
  const settings = useSettings().data;
  const pay = settings && payBy(settings);

  return (
    <footer
      className={cn(
        "mt-8 pb-[env(safe-area-inset-bottom)] md:mt-12 md:border-t md:bg-card",
        hideOnPhones && "max-md:hidden",
        roomForCartBar && "max-md:pb-[calc(5rem+env(safe-area-inset-bottom))]",
      )}
    >
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 px-4 pt-10 pb-8 max-md:hidden lg:grid-cols-[1.4fr_1.6fr_1fr_1fr] lg:gap-10">
        <div className="grid content-start gap-3">
          <Brand tone="dark" markClassName="h-9" />
          <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
            Grocery and daily essentials, from our shop to your door.
          </p>
          <CallShop className="w-fit" />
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
          </ul>
        </FooterColumn>

        {settings && (
          <FooterColumn title="Ordering">
            <ul className="grid gap-2.5 py-1 text-sm text-ink-2">
              <li className="flex items-center gap-2">
                <Truck className="size-4 shrink-0 text-add" aria-hidden />
                {deliveryFeeText(settings.deliveryFee)}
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
                  {settings.expressFee > 0
                    ? `Express +${formatPaise(settings.expressFee)}`
                    : "Express"}
                </li>
              )}
              {pay && (
                <li className="flex items-center gap-2">
                  <Wallet className="size-4 shrink-0 text-add" aria-hidden />
                  Pay by {pay}
                </li>
              )}
            </ul>
          </FooterColumn>
        )}
      </div>
      <div className="border-t bg-[#faf8f4] max-md:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-4 py-4 text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} Ankitmart</p>
          <p>All prices include taxes.</p>
        </div>
      </div>
      <PhoneFooter />
    </footer>
  );
}

/**
 * Phones: three rows on the page background with no lines: the logo, the button to call the shop,
 * then the copyright beside the privacy link. Delete account isn't linked from the footer: it's on the Account page, and Google
 * Play only needs its URL.
 */
function PhoneFooter() {
  return (
    <div className="grid px-4 pt-2 pb-1.5 md:hidden">
      {/* The mark has a white background; multiply lets the cream page show through it. */}
      <Brand tone="dark" markClassName="h-7 mix-blend-multiply" />
      <CallShop className="my-2 w-fit" />
      <div className="flex items-baseline justify-between gap-3 text-[11px] text-muted-foreground">
        <p>© {new Date().getFullYear()} Ankitmart · All prices include taxes.</p>
        <Link
          to="/privacy"
          className="-mr-2 rounded px-2 py-2.5 text-ink-2 hover:underline focus-ring"
        >
          Privacy
        </Link>
      </div>
    </div>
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
