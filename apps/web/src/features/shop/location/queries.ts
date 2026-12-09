import { useQuery } from "@tanstack/react-query";
import type { PincodeCheck, ServedAreaList } from "#shared";
import { api } from "@/lib/api.ts";

export const checkPincode = (code: string) => api.get<PincodeCheck>(`/pincodes/check/${code}`);

/** The areas the shop delivers to, for searching a delivery location by name or pincode. */
export const useServedAreas = () =>
  useQuery({
    queryKey: ["served-areas"],
    queryFn: () => api.get<ServedAreaList>("/pincodes"),
    staleTime: 10 * 60_000,
  });
