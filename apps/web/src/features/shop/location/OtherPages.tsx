import { Link } from "react-router";
import { useLoggedIn } from "../queries.ts";

/**
 * Links to the pages that open without a location, for the dialog that covers the header's and
 * footer's own links to them.
 */
export function OtherPages({ onLeave }: { onLeave: () => void }) {
  const pages = useLoggedIn()
    ? [
        ["/orders", "Your orders"],
        ["/account", "Account"],
        ["/privacy", "Privacy"],
      ]
    : [
        ["/login", "Log in"],
        ["/privacy", "Privacy"],
      ];
  return (
    <nav
      aria-label="Other pages"
      className="flex justify-center gap-2 border-t border-hairline px-5 py-1"
    >
      {pages.map(([to = "", label]) => (
        <Link
          key={to}
          to={to}
          onClick={onLeave}
          className="flex min-h-11 items-center rounded-sm px-3 text-[0.8125rem] font-medium text-ink-2 hover:text-ink hover:underline focus-ring"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
