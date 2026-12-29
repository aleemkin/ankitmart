import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Settings, UpdateSettingsBody } from "#shared";
import { adminApi } from "@/lib/api.ts";
import { adminKeys } from "../queries.ts";

/** `fresh` loads them again whenever the page opens, for the page where they're changed. */
export const useAdminSettings = ({ fresh = false } = {}) =>
  useQuery({
    queryKey: adminKeys.settings,
    queryFn: () => adminApi.get<Settings>("/admin/settings"),
    refetchOnMount: fresh ? "always" : true,
  });

/** `quiet` is for the form, which shows errors next to its fields. */
export function useSaveSettings({ quiet = false } = {}) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (patch: UpdateSettingsBody) => adminApi.patch<Settings>("/admin/settings", patch),
    meta: { quiet },
    onSuccess: (settings) => {
      client.setQueryData(adminKeys.settings, settings);
      // The shop's own copy too, in case the admin is also browsing it.
      void client.invalidateQueries({ queryKey: ["settings"] });
    },
  });
}
