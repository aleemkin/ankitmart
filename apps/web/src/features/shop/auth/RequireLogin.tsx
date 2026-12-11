import { Navigate, Outlet, useLocation } from "react-router";
import { PageSpinner } from "@/components/states.tsx";
import { customerSession } from "@/lib/session.ts";
import { useSessionStatus } from "@/lib/session-hooks.ts";

/** Pages for logged-in customers. Others are sent to log in, and come back here after. */
export function RequireLogin() {
  const status = useSessionStatus(customerSession);
  const location = useLocation();
  if (status === "checking") return <PageSpinner />;
  if (status === "out") {
    const next = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />;
  }
  return <Outlet />;
}
