// Loaded only on the address page, so Leaflet isn't in the shop's main download.
import "leaflet/dist/leaflet.css";
import { LocateFixed, MapPin } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet";
import type { LatLng } from "#shared";
import { Button } from "@/components/ui/button.tsx";
import { currentPosition } from "@/lib/geolocation.ts";

/**
 * The customer moves the map until the pin in the middle is on their door. Free OpenStreetMap
 * tiles, no API key. "Use my location" asks the phone where it is.
 */
export default function AddressMap({
  value,
  onChange,
}: {
  value: LatLng;
  onChange: (position: LatLng) => void;
}) {
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState<string>();
  const [target, setTarget] = useState<LatLng>();

  const locate = async () => {
    setLocating(true);
    setLocateError(undefined);
    try {
      const here = await currentPosition({ enableHighAccuracy: true });
      setTarget(here);
      onChange(here);
    } catch (e) {
      setLocateError(`${(e as Error).message} You can also move the map.`);
    }
    setLocating(false);
  };

  return (
    <div className="grid gap-2">
      <div className="relative isolate h-64 overflow-hidden rounded-xl border md:h-80">
        <MapContainer center={value} zoom={17} className="size-full" attributionControl>
          <TileLayer
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            maxZoom={19}
          />
          <FollowCenter onMove={onChange} />
          <FlyTo target={target} />
        </MapContainer>
        {/* The pin stays in the middle; the map moves under it. */}
        <MapPin
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-1/2 z-[1000] size-10 -translate-x-1/2 -translate-y-full fill-primary text-white drop-shadow-md"
        />
      </div>
      <Button type="button" variant="outline" onClick={() => void locate()} disabled={locating}>
        <LocateFixed className="size-5" aria-hidden />
        {locating ? "Finding you…" : "Use my current location"}
      </Button>
      {locateError && <p className="text-sm font-medium text-destructive">{locateError}</p>}
    </div>
  );
}

function FollowCenter({ onMove }: { onMove: (position: LatLng) => void }) {
  const map = useMap();
  const last = useRef(map.getCenter());
  useMapEvents({
    // Zooming and resizing end with this event too, but leave the pin where it was.
    moveend: () => {
      const center = map.getCenter();
      if (map.distance(last.current, center) <= 5) return;
      last.current = center;
      onMove({ lat: round(center.lat), lng: round(center.lng) });
    },
  });
  return null;
}

function FlyTo({ target }: { target: LatLng | undefined }) {
  const map = useMap();
  useEffect(() => {
    // Not animated: Leaflet throws if the page is left in the middle of its zoom animation.
    if (target) map.setView(target, 18, { animate: false });
  }, [map, target]);
  return null;
}

/** About 1 metre is precise enough for a door. */
const round = (n: number) => Math.round(n * 1e6) / 1e6;
