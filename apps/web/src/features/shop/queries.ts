// What every shop request shares: cache keys and shop settings.

import { useQuery } from "@tanstack/react-query";
import type { Settings } from "#shared";
import { api } from "@/lib/api.ts";

export const keys = {
  settings: ["settings"] as const,
};

export const useSettings = () =>
  useQuery({
    queryKey: keys.settings,
    queryFn: () => api.get<Settings>("/settings/public"),
    staleTime: 60_000,
  });
