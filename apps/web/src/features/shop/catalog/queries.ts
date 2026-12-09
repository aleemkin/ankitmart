import { useQuery } from "@tanstack/react-query";
import type { BannerList } from "#shared";
import { api } from "@/lib/api.ts";
import { keys } from "../queries.ts";

export const useBanners = () =>
  useQuery({
    queryKey: keys.banners,
    queryFn: () => api.get<BannerList>("/banners"),
    staleTime: 5 * 60_000,
  });
