import { Home, LocateFixed, MapPinOff, Navigation } from "lucide-react";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { PincodeCode } from "#shared";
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
import { currentPosition } from "@/lib/geolocation.ts";
import { useAddresses } from "../account/queries.ts";
import { useLoggedIn } from "../queries.ts";
import { AreaList } from "./AreaList.tsx";
import { deliveryLocation, locationPrompt } from "./location.ts";
import { nearestArea } from "./nearest-area.ts";
import { OtherPages } from "./OtherPages.tsx";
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
  const open = required || prompt.open;
  const anchor = useAnchor(open);

  const reset = () => {
    setText("");
    setError(undefined);
    setNotServed(undefined);
  };
  const close = () => {
    reset();
    locationPrompt.close();
  };

  /** `detected`: the area is our guess from the phone's position, so the customer is told so. */
  const choose = async (pincode: string, detected = false) => {
    setChecking(true);
    setError(undefined);
    try {
      const result = await checkPincode(pincode);
      if (result.serviceable) {
        deliveryLocation.set({ pincode, area: result.area ?? "" });
        const place = result.area ? `${result.area}, ${pincode}` : pincode;
        toast.success(
          detected
            ? `Nearest area we deliver to: ${place}. Not yours? Change it at the top.`
            : `Delivering to ${place}`,
        );
        close();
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
  const detect = async () => {
    setDetecting(true);
    setError(undefined);
    try {
      const here = await currentPosition({ maximumAge: 60_000 });
      const served = (areas.data ?? (await areas.refetch()).data)?.items;
      const nearest = served && nearestArea(here, served);
      if (nearest) await choose(nearest.code, true);
      else if (!served)
        setError("Couldn't load the areas we deliver to. Check your internet and try again.");
      else if (served.length === 0)
        setError("We're not delivering anywhere right now. Please check back later.");
      // Not "we don't deliver there": the area may just have no pin on the map yet.
      else
        setError(
          "We couldn't match your location to an area we deliver to. Search your area or pincode.",
        );
    } catch (e) {
      setError(`${(e as Error).message} You can also search your area.`);
    }
    setDetecting(false);
  };

  // Pincodes are often written with a space: "400 001".
  const unspaced = text.replace(/\s/g, "");
  const query = /^\d+$/.test(unspaced) ? unspaced : text.trim().toLowerCase();
  // The area the shop is delivering to now comes first, marked, so it's easy to keep.
  const current = deliveryLocation.use()?.pincode;
  const matches = (areas.data?.items ?? [])
    .filter((a) => a.area.toLowerCase().includes(query) || a.code.startsWith(query))
    .toSorted((a, b) => Number(b.code === current) - Number(a.code === current));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (PincodeCode.safeParse(query).success) return void choose(query);
    const only = matches.length === 1 ? matches[0] : undefined;
    if (only) return void choose(only.code);
    if (!areas.data)
      return setError("Our areas haven't loaded. Type your 6-digit pincode instead.");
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
        if (!next && !required) close();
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
                  onClick={() => void detect()}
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
                    placeholder="Search area or pincode"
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

              <AreaList
                areas={areas}
                matches={matches}
                query={query}
                current={current}
                checking={checking}
                onChoose={(pincode) => void choose(pincode)}
              />
            </form>
          </>
        )}
        {required && <OtherPages onLeave={close} />}
      </DialogContent>
    </Dialog>
  );
}
