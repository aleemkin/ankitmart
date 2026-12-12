import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AccountDeletionStatus, Address, AddressInput, AddressList, Me } from "#shared";
import { api } from "@/lib/api.ts";
import { customerSession } from "@/lib/session.ts";
import { keys, useLoggedIn } from "../queries.ts";

export function useUpdateName() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => api.patch<Me>("/me", { name }),
    onSuccess: (me) => client.setQueryData(keys.me, me),
  });
}

export function useAddresses() {
  const loggedIn = useLoggedIn();
  return useQuery({
    queryKey: keys.addresses,
    queryFn: () => api.get<AddressList>("/addresses"),
    enabled: loggedIn,
  });
}

export function useSaveAddress(id?: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: AddressInput) =>
      id ? api.patch<Address>(`/addresses/${id}`, input) : api.post<Address>("/addresses", input),
    meta: { quiet: true },
    onSuccess: () => client.invalidateQueries({ queryKey: keys.addresses }),
  });
}

export function useDeleteAddress() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/addresses/${id}`),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.addresses }),
  });
}

export function useDeletionStatus() {
  const loggedIn = useLoggedIn();
  return useQuery({
    queryKey: keys.deletion,
    queryFn: () => api.get<AccountDeletionStatus>("/me/deletion"),
    enabled: loggedIn,
    staleTime: 0,
  });
}

export function useDeleteAccount() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => api.delete("/me"),
    onSuccess: () => {
      customerSession.clear();
      client.clear();
    },
  });
}
