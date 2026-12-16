import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Settings, UpdateSettingsBody } from "#shared";
import { adminApi } from "@/lib/api.ts";
import { adminKeys } from "../queries.ts";

export const useAdminSettings = () =>
  useQuery({
    queryKey: adminKeys.settings,
    queryFn: () => adminApi.get<Settings>("/admin/settings"),
  });

export function useSaveSettings() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (patch: UpdateSettingsBody) => adminApi.patch<Settings>("/admin/settings", patch),
    meta: { quiet: true },
    onSuccess: (settings) => {
      client.setQueryData(adminKeys.settings, settings);
      // The shop's own copy too, in case the admin is also browsing it.
      void client.invalidateQueries({ queryKey: ["settings"] });
    },
  });
}
