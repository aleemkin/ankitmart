import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { toast } from "sonner";
import type { PincodeCheck, ServedAreaList } from "#shared";
import { api } from "@/lib/api.ts";
import { refreshOnReturn } from "../queries.ts";
import { deliveryLocation } from "./location.ts";

export const checkPincode = (code: string) => api.get<PincodeCheck>(`/pincodes/check/${code}`);

/** The areas the shop delivers to, for searching a delivery location by name or pincode. */
export const useServedAreas = () =>
  useQuery({
    queryKey: ["served-areas"],
    queryFn: () => api.get<ServedAreaList>("/pincodes"),
    staleTime: 10 * 60_000,
    ...refreshOnReturn,
    // Fails when offline instead of waiting, so the location dialog can say so.
    networkMode: "always",
    refetchOnReconnect: true,
  });

/**
 * The shop may stop delivering to the area chosen earlier. While the customer is shopping, that
 * area is then forgotten, so the location picker opens again. If the admin only renamed the area,
 * the new name is saved.
 */
export function useForgetClosedArea(shopping: boolean): void {
  const pincode = deliveryLocation.use()?.pincode;
  const { data: area } = useQuery({
    queryKey: ["chosen-area", pincode],
    queryFn: () => checkPincode(pincode ?? ""),
    enabled: shopping && pincode !== undefined,
    refetchInterval: 60_000,
    ...refreshOnReturn,
    // An old answer must not count when the same area is chosen again later.
    gcTime: 0,
  });
  useEffect(() => {
    if (!shopping || !pincode || !area) return;
    if (area.serviceable) {
      const saved = deliveryLocation.get();
      if (saved?.pincode === pincode && area.area && area.area !== saved.area) {
        deliveryLocation.set({ ...saved, area: area.area });
      }
      return;
    }
    deliveryLocation.set(null);
    toast.info(`We're not delivering to ${pincode} right now. Please choose another location.`);
  }, [shopping, pincode, area]);
}
