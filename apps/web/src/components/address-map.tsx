// Loaded only where a pin is set, so Leaflet isn't in the shop's main download.
import "leaflet/dist/leaflet.css";
import { latLng } from "leaflet";
import { LocateFixed, MapPin, Move } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet";
import type { LatLng } from "#shared";
import { Button } from "@/components/ui/button.tsx";
import { currentPosition, type Position } from "@/lib/geolocation.ts";

/** Further off than this, in metres, a position can't be somebody's door. */
const EXACT = 100;

/**
 * The person moves the map until the pin in the middle is where they want it. Free OpenStreetMap
 * tiles, no API key. "Use my current location" asks the phone where it is.
 *
 * `door` is for an address, where the pin has to be exact. The map is then locked until its
 * button (`unlock` is the label) is tapped, so scrolling the page never moves the pin. The same
 * after "Use my current location", as people scroll on from there. A rough position only moves
 * the map: `onRough` says that the pin still has to be placed.
 */
export default function AddressMap({
  value,
  onChange,
  door,
}: {
  value: LatLng;
  onChange: (position: LatLng) => void;
  door?: { unlock: string; onRough: () => void };
}) {
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState<string>();
  const [target, setTarget] = useState<Position>();
  const [unlocked, setUnlocked] = useState(!door);
  const [tiles, setTiles] = useState<"loading" | "failed" | "loaded">("loading");
  const [attempt, setAttempt] = useState(0);

  const locate = async () => {
    setLocating(true);
    setLocateError(undefined);
    try {
      const here = await currentPosition({ enableHighAccuracy: true });
      setTarget(here);
      setUnlocked(!door);
      if (door && here.accuracy > EXACT) {
        door.onRough();
        setLocateError(
          "We can only see roughly where you are. Tap the button on the map, then move the map until the pin is on your door.",
        );
      } else onChange({ lat: here.lat, lng: here.lng });
    } catch (e) {
      setLocateError(`${(e as Error).message} You can also move the map.`);
    }
    setLocating(false);
  };

  return (
    <div className="grid gap-2">
      <div className="relative isolate h-64 overflow-hidden rounded-xl border md:h-80">
        <MapContainer
          center={value}
          zoom={17}
          className="size-full"
          attributionControl
          // Zooming keeps the middle, so it never moves the pin.
          scrollWheelZoom="center"
          touchZoom="center"
          doubleClickZoom="center"
        >
          <TileLayer
            key={attempt}
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            maxZoom={19}
            eventHandlers={{
              tileload: () => setTiles("loaded"),
              tileerror: () => setTiles((now) => (now === "loaded" ? now : "failed")),
            }}
          />
          {/* Without its pictures, nobody can see where they put the pin. */}
          <Lock locked={!unlocked || tiles !== "loaded"} />
          <FollowCenter
            target={target}
            onMove={(position) => {
              setLocateError(undefined);
              onChange(position);
            }}
          />
        </MapContainer>
        {/* The pin stays in the middle; the map moves under it. */}
        <MapPin
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-1/2 z-[1000] size-10 -translate-x-1/2 -translate-y-full fill-primary text-white drop-shadow-md"
        />
        {tiles === "failed" ? (
          <div
            role="alert"
            className="absolute inset-0 z-[1001] flex flex-col items-center justify-center gap-3 bg-muted px-6 text-center text-sm font-medium"
          >
            The map didn't load. Check your internet, or use your current location.
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setTiles("loading");
                setAttempt(attempt + 1);
              }}
            >
              Try again
            </Button>
          </div>
        ) : (
          !unlocked && (
            <Button
              type="button"
              size="sm"
              disabled={tiles !== "loaded"}
              onClick={() => setUnlocked(true)}
              className="absolute bottom-7 left-1/2 z-[1001] -translate-x-1/2 shadow-md disabled:opacity-100"
            >
              <Move className="size-4" aria-hidden />
              {tiles === "loaded" ? door?.unlock : "Loading the map…"}
            </Button>
          )
        )}
      </div>
      <Button type="button" variant="outline" onClick={() => void locate()} disabled={locating}>
        <LocateFixed className="size-5" aria-hidden />
        {locating ? "Finding you…" : "Use my current location"}
      </Button>
      {locateError && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {locateError}
        </p>
      )}
      {door && tiles === "loaded" && !locateError && (
        <p className="text-sm text-muted-foreground">
          {unlocked
            ? "Move the map until the pin is on your door."
            : "Tap the button on the map, then move the map until the pin is on your door."}
        </p>
      )}
    </div>
  );
}

/** While locked, a swipe or the mouse wheel over the map scrolls the page. */
function Lock({ locked }: { locked: boolean }) {
  const map = useMap();
  useEffect(() => {
    const ways = [
      map.dragging,
      map.touchZoom,
      map.scrollWheelZoom,
      map.doubleClickZoom,
      map.boxZoom,
      map.keyboard,
    ];
    for (const way of ways) {
      if (locked) way.disable();
      else way.enable();
    }
  }, [map, locked]);
  return null;
}

/** Tells where the pin is after the person moved the map, and moves the map to `target`. */
function FollowCenter({
  target,
  onMove,
}: {
  target: Position | undefined;
  onMove: (position: LatLng) => void;
}) {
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
  useEffect(() => {
    if (!target) return;
    last.current = latLng(target); // this move isn't the person's own
    // Not animated: Leaflet throws if the page is left in the middle of its zoom animation.
    map.setView(target, target.accuracy > EXACT ? 16 : 18, { animate: false });
  }, [map, target]);
  return null;
}

/** About 1 metre is precise enough for a door. */
const round = (n: number) => Math.round(n * 1e6) / 1e6;
