import { useMutation } from "@tanstack/react-query";
import type { AdminSession } from "#shared";
import { adminApi } from "@/lib/api.ts";
import { adminSession } from "@/lib/session.ts";

export function useAdminLogin() {
  return useMutation({
    mutationFn: (body: { username: string; password: string }) =>
      adminApi.post<AdminSession>("/admin/auth/login", { ...body, client: "web" }),
    meta: { quiet: true },
    onSuccess: (session) => adminSession.signIn(session),
  });
}

export function useAdminLogout() {
  return useMutation({
    mutationFn: () => adminApi.post("/admin/auth/logout", { client: "web" }),
    onSettled: () => adminSession.clear(),
  });
}
