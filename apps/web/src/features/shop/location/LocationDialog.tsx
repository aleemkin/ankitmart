import { Home, LocateFixed, MapPin, MapPinOff, Navigation } from "lucide-react";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import type { ServedArea } from "#shared";
import { BrandMark } from "@/components/brand.tsx";
import { Notice } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx";
import { problemOf } from "@/lib/api.ts";
import { cn } from "@/lib/utils.ts";
import { useAddresses } from "../account/queries.ts";
import { useLoggedIn } from "../queries.ts";
import { deliveryLocation, locationPrompt } from "./location.ts";
import { nearestArea } from "./nearest-area.ts";
import { checkPincode, useServedAreas } from "./queries.ts";
import { LIST, ResultRow } from "./ResultRow.tsx";
import { useAnchor } from "./use-anchor.ts";

/**
 * "Choose your delivery location". With no location yet it opens by itself and can't be closed:
 * what the shop sells depends on the area, so nothing else happens until one is chosen.
 * Afterwards it opens from the header to change it.
 *
 * Search matches the areas the shop delivers to, by name or pincode; any other 6-digit pincode
 * is checked and gets a clear "not yet" answer.
 */
export function LocationDialog({ required }: { required: boolean }) {
  const prompt = locationPrompt.use();
  const loggedIn = useLoggedIn();
  const addresses = useAddresses();
  const areas = useServedAreas();
  const [text, setText] = useState("");
  const [error, setError] = useState<string>();
  const [notServed, setNotServed] = useState<string>();
  const [checking, setChecking] = useState(false);
  const [detecting, setDetecting] = useState(false);
  /** The areas list starts with one area; "View more" shows the rest. */
  const [allAreas, setAllAreas] = useState(false);
  const open = required || prompt.open;
  const anchor = useAnchor(open);

  const reset = () => {
    setText("");
    setError(undefined);
    setNotServed(undefined);
    setAllAreas(false);
  };

  const choose = async (pincode: string) => {
    setChecking(true);
    setError(undefined);
    try {
      const result = await checkPincode(pincode);
      if (result.serviceable) {
        deliveryLocation.set({ pincode, area: result.area ?? "" });
        toast.success(`Delivering to ${result.area ? `${result.area}, ` : ""}${pincode}`);
        reset();
        locationPrompt.close();
      } else {
        setNotServed(pincode);
      }
    } catch (e) {
      setError(problemOf(e).message);
    } finally {
      setChecking(false);
    }
  };

  /** Finds the phone's position and picks the nearest area the shop delivers to. */
  const detect = () => {
    if (!navigator.geolocation) {
      setError("This browser can't share your location. Search your area instead.");
      return;
    }
    setDetecting(true);
    setError(undefined);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setDetecting(false);
        const here = { lat: position.coords.latitude, lng: position.coords.longitude };
        const nearest = nearestArea(here, areas.data?.items ?? []);
        if (nearest) void choose(nearest.code);
        else
          setError(
            "We don't deliver where you are yet. If you're nearby, search your area or pincode.",
          );
      },
      () => {
        setDetecting(false);
        setError("Couldn't get your location. Allow location access, or search your area.");
      },
      { timeout: 15_000, maximumAge: 60_000 },
    );
  };

  const query = text.trim().toLowerCase();
  // The area the shop is delivering to now comes first, marked, so it's easy to keep.
  const current = deliveryLocation.use()?.pincode;
  const matches: ServedArea[] = (
    query
      ? (areas.data?.items ?? []).filter(
          (a) => a.area.toLowerCase().includes(query) || a.code.startsWith(query),
        )
      : (areas.data?.items ?? [])
  ).toSorted((a, b) => Number(b.code === current) - Number(a.code === current));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (/^[1-9]\d{5}$/.test(query)) return void choose(query);
    const only = matches.length === 1 ? matches[0] : undefined;
    if (only) return void choose(only.code);
    setError(
      matches.length === 0
        ? "We couldn't find that area. Try your 6-digit pincode."
        : "Pick your area from the list.",
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !required) {
          reset();
          locationPrompt.close();
        }
      }}
    >
      <DialogContent
        showCloseButton={!required && !notServed}
        onEscapeKeyDown={(e) => required && e.preventDefault()}
        onPointerDownOutside={(e) => required && e.preventDefault()}
        onInteractOutside={(e) => required && e.preventDefault()}
        style={anchor ? { left: anchor.left, top: anchor.top, translate: "none" } : undefined}
        className="top-[8vh] max-h-[84vh] translate-y-0 gap-0 overflow-y-auto rounded-none border-0 bg-[#f4f6fb] p-0 shadow-[0_4px_24px_rgba(0,0,0,0.18)] sm:max-w-[28rem] [&>button]:top-2 [&>button]:right-2 [&>button]:opacity-100"
      >
        {notServed ? (
          <div className="flex flex-col items-center px-6 py-8 text-center">
            <MapPinOff className="mb-4 size-10 text-ink-3" aria-hidden />
            <DialogTitle className="font-sans text-lg font-bold tracking-normal">
              We don't deliver to {notServed} yet
            </DialogTitle>
            <DialogDescription className="mt-2 max-w-sm">
              We're a local shop and deliver to a few areas nearby. Try another pincode, such as
              where you work or a family member lives.
            </DialogDescription>
            <Button
              className="mt-6 h-10 rounded-lg bg-add px-6 text-white hover:bg-add/90"
              onClick={() => setNotServed(undefined)}
            >
              Try another location
            </Button>
          </div>
        ) : (
          <>
            {required ? (
              <DialogHeader className="flex-row items-center gap-3 px-5 pt-5 text-left">
                <BrandMark className="h-10 rounded-lg" />
                <div className="grid gap-1">
                  <DialogTitle className="font-sans text-base font-semibold tracking-normal text-ink">
                    Welcome to Ankitmart
                  </DialogTitle>
                  <DialogDescription className="text-[0.8125rem] leading-snug">
                    Please provide your delivery location to see products available in your area.
                  </DialogDescription>
                </div>
              </DialogHeader>
            ) : (
              <DialogHeader className="px-5 pt-5 text-left">
                <DialogTitle className="font-sans text-[0.9375rem] font-medium tracking-normal text-ink">
                  Change Location
                </DialogTitle>
                <DialogDescription className="sr-only">
                  Detect your location or search your area.
                </DialogDescription>
              </DialogHeader>
            )}

            <form onSubmit={submit} noValidate className="grid gap-2 px-5 pt-[15px] pb-5">
              {prompt.reason && <Notice icon={Navigation}>{prompt.reason}</Notice>}
              <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:gap-0">
                <Button
                  type="button"
                  onClick={detect}
                  disabled={detecting || checking}
                  className="h-10 shrink-0 rounded-[4px] bg-add px-4 text-[0.8125rem] font-medium text-white hover:bg-add/90 sm:h-8 sm:w-[122px] sm:px-0 sm:text-xs"
                >
                  <LocateFixed className="size-4 sm:hidden" aria-hidden />
                  {detecting ? "Finding you…" : "Detect my location"}
                </Button>
                <span className="flex items-center justify-center gap-3 sm:mx-1 sm:gap-0">
                  <span
                    aria-hidden
                    className="h-px flex-1 bg-hairline-strong sm:w-2.5 sm:flex-none"
                  />
                  <span className="flex size-[30px] shrink-0 items-center justify-center rounded-full border border-hairline-strong bg-white text-[0.5625rem] font-medium text-ink-3">
                    OR
                  </span>
                  <span
                    aria-hidden
                    className="h-px flex-1 bg-hairline-strong sm:w-2.5 sm:flex-none"
                  />
                </span>
                <label className="block flex-1">
                  <span className="sr-only">Search your area or pincode</span>
                  <input
                    type="search"
                    inputMode="search"
                    autoComplete="postal-code"
                    placeholder="search delivery location"
                    value={text}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? "location-error" : undefined}
                    onChange={(e) => {
                      setText(e.target.value);
                      setError(undefined);
                    }}
                    className="h-10 w-full rounded-lg border border-hairline-strong bg-white px-3 text-base outline-none placeholder:text-ink-2 focus:border-add sm:h-9 sm:text-sm aria-invalid:border-destructive"
                  />
                </label>
              </div>
              {error && (
                <p
                  id="location-error"
                  role="alert"
                  className="text-sm font-medium text-destructive"
                >
                  {error}
                </p>
              )}

              {loggedIn && (addresses.data?.items.length ?? 0) > 0 && (
                <div className="mt-3">
                  <p className="mb-1.5 text-xs font-medium text-ink-2">Your saved addresses</p>
                  <ul className={LIST}>
                    {addresses.data?.items.map((address) => (
                      <li key={address.id}>
                        <ResultRow
                          icon={Home}
                          title={address.label}
                          detail={`${address.line1}, ${address.pincode}`}
                          disabled={checking}
                          onClick={() => void choose(address.pincode)}
                        />
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-3">
                <div className="mb-1.5 flex items-baseline justify-between gap-3">
                  <p className="text-xs font-medium text-ink-2">
                    {query ? "Matching areas we deliver to" : "Areas we deliver to"}
                  </p>
                  {matches.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setAllAreas(!allAreas)}
                      aria-expanded={allAreas}
                      className="rounded-sm text-xs font-semibold text-add hover:underline focus-ring"
                    >
                      {allAreas ? "Show less" : `View ${matches.length - 1} more`}
                    </button>
                  )}
                </div>
                <ul className={cn(LIST, "max-h-64 overflow-y-auto")}>
                  {(allAreas ? matches : matches.slice(0, 1)).map((area) => (
                    <li key={area.code}>
                      <ResultRow
                        icon={MapPin}
                        title={area.area}
                        detail={area.code}
                        current={area.code === current}
                        disabled={checking}
                        onClick={() => void choose(area.code)}
                      />
                    </li>
                  ))}
                  {query && matches.length === 0 && (
                    <li className="px-3 py-3 text-sm text-ink-2">
                      {/^\d{6}$/.test(query)
                        ? "Press Enter to check this pincode."
                        : "No area by that name. Try your 6-digit pincode."}
                    </li>
                  )}
                </ul>
              </div>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
