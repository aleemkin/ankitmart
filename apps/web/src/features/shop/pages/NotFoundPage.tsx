import { SearchX, TriangleAlert } from "lucide-react";
import { isRouteErrorResponse, Link, useRouteError } from "react-router";
import { EmptyState } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";

export function NotFoundPage() {
  return (
    <EmptyState
      pageTitle
      icon={SearchX}
      art="not-found"
      title="Page not found"
      action={
        <Button asChild>
          <Link to="/">Go to the shop</Link>
        </Button>
      }
      className="min-h-[60vh] justify-center"
    >
      The link may be old, or the page has moved.
    </EmptyState>
  );
}

/** Shown when a page crashes, instead of a blank screen. */
export function RouteError() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />;
  // A new version of the site was deployed and an old page piece is gone: reloading fixes it.
  const stale =
    error instanceof Error &&
    /dynamically imported module|Importing a module script failed/i.test(error.message);
  // Without internet, a page that isn't downloaded yet fails in the same way.
  const offline = stale && !navigator.onLine;
  const admin = window.location.pathname.startsWith("/admin");
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <EmptyState
        pageTitle
        icon={TriangleAlert}
        title={
          offline
            ? "No internet connection"
            : stale
              ? "AnkitMart was updated"
              : "Something went wrong"
        }
        action={
          <>
            <Button onClick={() => window.location.reload()}>Reload the page</Button>
            {!stale && (
              <Button variant="outline" asChild>
                {/* Not a Link: a full load also clears whatever made the page crash. */}
                <a href={admin ? "/admin" : "/"}>
                  {admin ? "Go to the admin panel" : "Go to the shop"}
                </a>
              </Button>
            )}
          </>
        }
      >
        {offline
          ? "Check your internet, then reload the page."
          : stale
            ? "Reload to get the latest version."
            : "Please reload the page. If it keeps happening, try again later."}
      </EmptyState>
    </div>
  );
}
