import { useQuery } from "@tanstack/react-query";
import type { BannerInput, BannerList } from "#shared";
import { adminApi } from "@/lib/api.ts";
import { adminKeys, useSaveItem } from "../queries.ts";

export const useAdminBanners = () =>
  useQuery({
    queryKey: adminKeys.banners,
    queryFn: () => adminApi.get<BannerList>("/admin/banners"),
  });

export const useSaveBanner = () =>
  useSaveItem<BannerInput>("/admin/banners", adminKeys.banners, true);
