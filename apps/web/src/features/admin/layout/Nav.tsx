import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { useAdminLogout } from "../queries.ts";

export function LogoutButton() {
  const logout = useAdminLogout();
  return (
    <Button
      variant="outline"
      className="w-full"
      disabled={logout.isPending}
      onClick={() => logout.mutate()}
    >
      <LogOut className="size-4" aria-hidden />
      Log out
    </Button>
  );
}
