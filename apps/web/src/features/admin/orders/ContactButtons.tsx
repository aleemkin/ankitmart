import { Navigation, Phone } from "lucide-react";
import type { AdminOrder } from "#shared";
import { Button } from "@/components/ui/button.tsx";
import { formatPhone } from "@/lib/format.ts";

/** Call the person receiving the order, and open the phone's map app at the delivery pin. */
export function ContactButtons({ address }: { address: AdminOrder["address"] }) {
  const { phone, location, name } = address;
  return (
    <>
      {phone && (
        <Button variant="outline" size="sm" asChild>
          <a href={`tel:${phone}`} aria-label={`Call ${formatPhone(phone)}`}>
            <Phone className="size-4" aria-hidden />
            Call
          </a>
        </Button>
      )}
      {location && (
        <Button variant="outline" size="sm" asChild>
          {/* Opens Organic Maps, OsmAnd or whichever map app the phone has. */}
          <a
            href={`geo:${location.lat},${location.lng}?q=${location.lat},${location.lng}(${encodeURIComponent(name)})`}
          >
            <Navigation className="size-4" aria-hidden />
            Navigate
          </a>
        </Button>
      )}
    </>
  );
}
