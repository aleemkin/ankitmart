import { MapPin } from "lucide-react";
import { useState } from "react";
import { PincodeCode, type ServedArea } from "#shared";
import { cn } from "@/lib/utils.ts";
import { CallShop } from "../CallShop.tsx";
import type { useServedAreas } from "./queries.ts";
import { LIST, ResultRow } from "./ResultRow.tsx";

/** How many areas show before "View more". */
const FIRST = 6;

/** What's wrong with digits that aren't a pincode. */
export const pincodeMistake = (digits: string) =>
  digits.length < 6
    ? "Type all 6 digits of your pincode."
    : "Check the pincode: it has 6 digits and doesn't start with 0.";

/**
 * The areas the shop delivers to. Before anything is typed it shows a few, and "View more" shows
 * the rest; a search shows every match. A pincode that isn't among them gets a button to check it.
 */
export function AreaList({
  areas,
  matches,
  query,
  current,
  checking,
  onChoose,
}: {
  areas: ReturnType<typeof useServedAreas>;
  /** The areas that match `query`: all of them while it's empty. */
  matches: ServedArea[];
  query: string;
  /** The pincode the shop is delivering to now. */
  current: string | undefined;
  checking: boolean;
  onChoose: (pincode: string) => void;
}) {
  const [all, setAll] = useState(false);

  const noAreas = areas.data?.items.length === 0;
  const unlisted = matches.length === 0 && !noAreas;
  const canCheck = unlisted && PincodeCode.safeParse(query).success;

  return (
    <div className="mt-3">
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <p className="text-xs font-medium text-ink-2">
          {query && matches.length > 0 && "Matching areas we deliver to"}
          {!query && "Areas we deliver to"}
        </p>
        {!query && matches.length > FIRST && (
          <button
            type="button"
            onClick={() => setAll(!all)}
            aria-expanded={all}
            className="rounded-sm text-xs font-semibold text-add hover:underline focus-ring"
          >
            {all ? "Show less" : `View ${matches.length - FIRST} more`}
          </button>
        )}
      </div>
      <ul className={cn(LIST, "max-h-64 overflow-y-auto")}>
        {(all || query ? matches : matches.slice(0, FIRST)).map((area) => (
          <li key={area.code}>
            <ResultRow
              icon={MapPin}
              title={area.area}
              detail={area.code}
              current={area.code === current}
              disabled={checking}
              onClick={() => onChoose(area.code)}
            />
          </li>
        ))}
        {noAreas && (
          <li className="grid gap-3 px-3 py-3 text-sm text-ink-2">
            We're not delivering anywhere right now. Please check back later.
            <CallShop />
          </li>
        )}
        {canCheck && (
          <li>
            {/* Submits the form, for phones whose keyboard shows no Enter key. */}
            <button
              type="submit"
              disabled={checking}
              className="w-full px-3 py-3 text-left text-sm font-semibold text-add transition-colors hover:bg-[#f8f8f8] focus-visible:bg-[#f8f8f8] focus-visible:outline-none disabled:opacity-60"
            >
              {checking ? "Checking…" : `Check pincode ${query}`}
            </button>
          </li>
        )}
        {unlisted && !canCheck && (
          <li className="px-3 py-3 text-sm text-ink-2">
            {/^\d+$/.test(query)
              ? pincodeMistake(query)
              : areas.data
                ? "No area by that name. Try your 6-digit pincode."
                : areas.isPending
                  ? "Loading areas…"
                  : "Couldn't load our areas. Type your 6-digit pincode instead."}
          </li>
        )}
      </ul>
    </div>
  );
}
