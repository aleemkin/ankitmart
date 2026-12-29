import { Navigate, Outlet, useLocation } from "react-router";
import { LoadError, PageSpinner } from "@/components/states.tsx";
import { OFFLINE } from "@/lib/api.ts";
import { customerSession } from "@/lib/session.ts";
import { useSessionStatus } from "@/lib/session-hooks.ts";
import { forgetChoices } from "../checkout/choices.ts";

// Also when the login ends in another tab. Here, because checkout is one of these pages.
customerSession.subscribe(() => {
  if (customerSession.status === "out") forgetChoices();
});

/** Pages for logged-in customers. Others are sent to log in, and come back here after. */
export function RequireLogin() {
  const status = useSessionStatus(customerSession);
  const location = useLocation();
  if (status === "checking") return <PageSpinner />;
  if (status === "unreachable") {
    return <LoadError error={new Error(OFFLINE)} onRetry={() => void customerSession.refresh()} />;
  }
  if (status === "out") {
    const next = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />;
  }
  return <Outlet />;
}
