import { useQuery } from "@tanstack/react-query";
import type { SlotInput, SlotList } from "#shared";
import { adminApi } from "@/lib/api.ts";
import { adminKeys, useSaveItem } from "../queries.ts";

export const useAdminSlots = () =>
  useQuery({
    queryKey: adminKeys.slots,
    queryFn: () => adminApi.get<SlotList>("/admin/slots"),
  });

export const useSaveSlot = ({ quiet = false } = {}) =>
  useSaveItem<SlotInput>("/admin/slots", adminKeys.slots, quiet);
