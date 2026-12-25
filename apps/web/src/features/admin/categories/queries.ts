import { useQuery } from "@tanstack/react-query";
import type { CategoryInput, CategoryList } from "#shared";
import { adminApi } from "@/lib/api.ts";
import { adminKeys, useSaveItem } from "../queries.ts";

export const useAdminCategories = () =>
  useQuery({
    queryKey: adminKeys.categories,
    queryFn: () => adminApi.get<CategoryList>("/admin/categories"),
  });

export const useSaveCategory = () =>
  useSaveItem<CategoryInput>("/admin/categories", adminKeys.categories, true);
