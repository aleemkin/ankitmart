import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Me } from "#shared";
import { api } from "@/lib/api.ts";
import { keys } from "../queries.ts";

export function useUpdateName() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => api.patch<Me>("/me", { name }),
    onSuccess: (me) => client.setQueryData(keys.me, me),
  });
}
