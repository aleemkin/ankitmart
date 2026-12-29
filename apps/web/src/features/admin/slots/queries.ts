import { useMutation, useQuery } from "@tanstack/react-query";
import type { Slot, SlotInput, SlotList } from "#shared";
import { adminApi } from "@/lib/api.ts";
import { adminKeys, saveTo, useRefresh, useSaveItem } from "../queries.ts";

export const useAdminSlots = () =>
  useQuery({
    queryKey: adminKeys.slots,
    queryFn: () => adminApi.get<SlotList>("/admin/slots"),
  });

export const useSaveSlot = () => useSaveItem<SlotInput>("/admin/slots", adminKeys.slots, true);

/** Switches a slot on or off, and nothing else. */
export function useSwitchSlot() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async ({ id, isActive }: Pick<Slot, "id" | "isActive">) => {
      // The API saves the whole slot, and the one on screen can be older than a change made since.
      const { items } = await adminApi.get<SlotList>("/admin/slots");
      const { label, startTime } = items.find((slot) => slot.id === id) ?? {};
      return saveTo<Slot>("/admin/slots", id, { label, startTime, isActive });
    },
    onSettled: () => refresh(adminKeys.slots),
  });
}
