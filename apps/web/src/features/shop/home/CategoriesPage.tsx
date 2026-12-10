import { Page } from "@/components/page.tsx";
import { CategoryGrid } from "./CategoryGrid.tsx";

/** Every category, for the Categories tab on phones. */
export function CategoriesPage() {
  return (
    <Page className="grid gap-4 pt-5">
      <h1 className="font-sans text-lg font-bold tracking-normal text-ink md:text-2xl">
        All categories
      </h1>
      <CategoryGrid />
    </Page>
  );
}
