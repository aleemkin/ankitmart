import { Navigation, Phone } from "lucide-react";
import type { AdminOrder } from "#shared";
import { Button } from "@/components/ui/button.tsx";
import { formatPhone } from "@/lib/format.ts";

/** Only the icon on a phone, where the next step's button needs the room. */
const COMPACT = "h-9 w-11 px-0 sm:w-auto sm:px-3";

/** Call the person receiving the order, and open the delivery pin on a map. */
export function ContactButtons({ address }: { address: AdminOrder["address"] }) {
  const { phone, location, name } = address;
  // A computer has no app for geo: links, so a mouse gets the map's website instead.
  const computer = window.matchMedia("(pointer: fine)").matches;
  return (
    <>
      {phone && (
        <Button variant="outline" size="sm" className={COMPACT} asChild>
          <a href={`tel:${phone}`} aria-label={`Call ${formatPhone(phone)}`}>
            <Phone className="size-4" aria-hidden />
            <span className="sr-only sm:not-sr-only">Call</span>
          </a>
        </Button>
      )}
      {location && (
        <Button variant="outline" size="sm" className={COMPACT} asChild>
          {computer ? (
            <a
              href={`https://www.openstreetmap.org/?mlat=${location.lat}&mlon=${location.lng}#map=17/${location.lat}/${location.lng}`}
              target="_blank"
              rel="noreferrer"
            >
              <Navigation className="size-4" aria-hidden />
              <span className="sr-only sm:not-sr-only">Map</span>
            </a>
          ) : (
            // Opens Organic Maps, OsmAnd or whichever map app the phone has.
            <a
              href={`geo:${location.lat},${location.lng}?q=${location.lat},${location.lng}(${encodeURIComponent(name)})`}
            >
              <Navigation className="size-4" aria-hidden />
              <span className="sr-only sm:not-sr-only">Navigate</span>
            </a>
          )}
        </Button>
      )}
    </>
  );
}
