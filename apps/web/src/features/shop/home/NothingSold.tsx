import { PackageOpen } from "lucide-react";
import { EmptyState } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { CallShop } from "../CallShop.tsx";
import { useProducts } from "../catalog/queries.ts";
import { deliveryLocation, locationPrompt } from "../location/location.ts";

/** For an area without any product yet. The rows of products hide themselves when empty. */
export function NothingSold() {
  const location = deliveryLocation.use();
  const products = useProducts({}, location !== null);
  if (!location || products.isPlaceholderData || products.data?.total !== 0) return null;
  return (
    <EmptyState
      icon={PackageOpen}
      art="empty-box"
      title={`Nothing is sold in ${location.area || location.pincode} yet`}
      action={
        <>
          <Button onClick={() => locationPrompt.open()}>Change location</Button>
          <CallShop />
        </>
      }
    >
      We're still adding products for pincode {location.pincode}. Please check back soon, or choose
      another delivery location.
    </EmptyState>
  );
}
