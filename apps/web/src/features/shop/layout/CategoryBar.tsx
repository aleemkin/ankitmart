import { LayoutGrid, ShoppingBasket } from "lucide-react";
import { type ReactNode, useEffect, useRef } from "react";
import { Link, useMatch } from "react-router";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { cn } from "@/lib/utils.ts";
import { useCategories } from "../catalog/queries.ts";

/**
 * Every category in a row to swipe through, as Zepto has it: pinned under the header on the
 * home and category pages, so another one is always a tap away. It lives in the layout, so it
 * keeps its place when moving between those pages.
 */
export function CategoryBar() {
  const home = useMatch("/") !== null;
  const slug = useMatch("/c/:slug")?.params.slug;
  if (!home && slug === undefined) return null;
  return <Bar slug={slug} />;
}

function Bar({ slug }: { slug: string | undefined }) {
  const categories = useCategories();
  const items = categories.data?.items ?? [];
  const row = useRef<HTMLUListElement>(null);

  // Bring the open category to the middle of the row, without moving the page itself.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs again when the page or list changes
  useEffect(() => {
    const current = row.current?.querySelector<HTMLElement>("[aria-current]")?.parentElement;
    if (!row.current || !current) return;
    row.current.scrollLeft =
      current.offsetLeft - (row.current.clientWidth - current.offsetWidth) / 2;
  }, [slug, items.length]);

  if (!categories.isPending && items.length === 0) return null;

  return (
    <nav
      aria-label="Browse categories"
      // Pinned a pixel under the bar above it: the search box on phones, the header from md up.
      className="sticky top-[3.875rem] z-20 border-b border-border/70 bg-background md:top-20"
    >
      <ul
        ref={row}
        className="relative mx-auto flex w-full max-w-6xl gap-1 overflow-x-auto px-3 [scrollbar-width:none] motion-safe:scroll-smooth"
      >
        {categories.isPending ? (
          Array.from({ length: 8 }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: placeholders have no identity
            <li key={i} className="flex h-[4.25rem] w-[4.5rem] shrink-0 flex-col items-center pt-2">
              <Skeleton className="size-8 rounded-full" />
              <Skeleton className="mt-1.5 h-3 w-12" />
            </li>
          ))
        ) : (
          <>
            <BarItem to="/" label="All" current={slug === undefined}>
              <LayoutGrid className="size-5" aria-hidden />
            </BarItem>
            {items.map((category) => (
              <BarItem
                key={category.id}
                to={`/c/${category.slug}`}
                label={category.name}
                current={category.slug === slug}
              >
                {category.image ? (
                  <img
                    src={category.image.url}
                    alt=""
                    width={32}
                    height={32}
                    className="size-full object-contain"
                  />
                ) : (
                  <ShoppingBasket className="size-5" aria-hidden />
                )}
              </BarItem>
            ))}
          </>
        )}
      </ul>
    </nav>
  );
}

function BarItem({
  to,
  label,
  current,
  children,
}: {
  to: string;
  label: string;
  current: boolean;
  children: ReactNode;
}) {
  return (
    <li className="shrink-0">
      <Link
        to={to}
        aria-current={current ? "page" : undefined}
        className={cn(
          "flex h-[4.25rem] min-w-[4.5rem] flex-col items-center gap-1 rounded-t-lg border-b-[3px] px-2 pt-2 text-xs font-semibold whitespace-nowrap transition-colors focus-ring focus-visible:ring-inset",
          current ? "border-add text-add" : "border-transparent text-ink hover:border-hairline",
        )}
      >
        <span className="flex size-8 items-center justify-center overflow-hidden rounded-full bg-tile">
          {children}
        </span>
        {label}
      </Link>
    </li>
  );
}
