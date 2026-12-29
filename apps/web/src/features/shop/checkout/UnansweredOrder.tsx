import { CircleHelp } from "lucide-react";
import { Link, useLocation } from "react-router";
import { Notice } from "@/components/states.tsx";
import { useUnansweredOrder } from "./submit-order.ts";

/**
 * What became of an order whose answer got lost, such as when the connection dropped. For the
 * cart, checkout and Your orders; shows nothing when there is no such order.
 */
export function UnansweredOrder({ className }: { className?: string }) {
  const state = useUnansweredOrder();
  const onOrders = useLocation().pathname === "/orders";
  if (!state) return null;
  return (
    <Notice tone={state === "unknown" ? "warning" : "info"} icon={CircleHelp} className={className}>
      {state === "checking" && "Checking whether your last order went through…"}
      {state === "not-placed" &&
        "Your last order doesn't seem to have been placed. You can place it now."}
      {state === "unknown" &&
        (onOrders ? (
          "We couldn't confirm your last order yet. If it went through, it will show here."
        ) : (
          <>
            We couldn't confirm your order. It may have gone through, so please check{" "}
            <Link to="/orders" className="font-semibold underline">
              Your orders
            </Link>{" "}
            before trying again.
          </>
        ))}
    </Notice>
  );
}
