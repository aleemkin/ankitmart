import { PackageX } from "lucide-react";
import { Link } from "react-router";
import { TabTitle } from "@/components/page.tsx";
import { EmptyState, PageSpinner } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { deliveryLocation, locationPrompt } from "../../location/location.ts";
import { useProductAnywhere } from "../queries.ts";

/** In place of a product that isn't sold where the customer wants delivery, or not at all. */
export function Unavailable({ slug, mistyped }: { slug: string; mistyped: boolean }) {
  const location = deliveryLocation.use();
  const elsewhere = useProductAnywhere(slug, location !== null && !mistyped);
  if (elsewhere.isLoading) return <PageSpinner />;

  const toShop = (
    <Button asChild variant={elsewhere.data ? "outline" : "default"}>
      <Link to="/">Back to the shop</Link>
    </Button>
  );
  if (elsewhere.data && location) {
    return (
      <>
        <TabTitle name={elsewhere.data.name} />
        <EmptyState
          pageTitle
          icon={PackageX}
          art="empty-box"
          title={`Not sold in ${location.area ? `${location.area} (${location.pincode})` : location.pincode}`}
          action={
            <>
              <Button onClick={() => locationPrompt.open()}>Change location</Button>
              {toShop}
            </>
          }
        >
          To order it, choose another delivery location.
        </EmptyState>
      </>
    );
  }
  return (
    <EmptyState
      pageTitle
      icon={PackageX}
      art="empty-box"
      title="This product isn't available"
      action={toShop}
    >
      It may have been removed, or it isn't sold in your area.
    </EmptyState>
  );
}
