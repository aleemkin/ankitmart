import { ShoppingBasket } from "lucide-react";
import { Link } from "react-router";
import { Picture } from "@/components/product-image.tsx";
import { LoadError } from "@/components/states.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useCategories } from "../catalog/queries.ts";

/** Categories as Blinkit lays them out: the photo on a pale blue tile, the name in two lines below. */
export function CategoryGrid() {
  const categories = useCategories();
  const grid =
    "grid grid-cols-4 gap-x-3 gap-y-4 sm:grid-cols-6 md:grid-cols-8 md:gap-x-4 lg:grid-cols-10";

  if (categories.isPending) {
    return (
      <div className={grid}>
        {Array.from({ length: 8 }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: placeholders have no identity
          <Skeleton key={i} className="aspect-[4/5] rounded-xl" />
        ))}
      </div>
    );
  }
  if (!categories.data) {
    return <LoadError error={categories.error} onRetry={() => void categories.refetch()} />;
  }
  const { items } = categories.data;
  if (items.length === 0) return null;

  return (
    <ul className={grid}>
      {items.map((category) => (
        <li key={category.id}>
          <Link
            to={`/c/${category.slug}`}
            className="group flex flex-col items-center gap-1.5 rounded-[12px] text-center focus-ring"
          >
            <span className="block aspect-square w-full overflow-hidden rounded-[12px] bg-tile p-2">
              <Picture
                src={category.image?.url}
                alt=""
                width={256}
                height={256}
                loading="lazy"
                className="size-full rounded-[8px] object-contain"
                fallback={
                  <span className="flex size-full items-center justify-center rounded-lg bg-white/70">
                    <ShoppingBasket className="size-7" aria-hidden />
                  </span>
                }
              />
            </span>
            <span className="line-clamp-2 text-xs leading-4 font-semibold text-ink md:text-[0.8125rem]">
              {category.name}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
