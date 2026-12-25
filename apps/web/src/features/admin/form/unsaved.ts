import { useEffect, useRef } from "react";
import { useBlocker } from "react-router";

/**
 * Asks before leaving a form with unsaved changes, by a link, the back button or closing the tab.
 * Returns a function that lets the next navigation through, for a form that leaves once it's saved.
 */
export function useUnsavedWarning(dirty: boolean, saving: boolean) {
  const saved = useRef(false);
  useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty &&
      !saved.current &&
      currentLocation.pathname !== nextLocation.pathname &&
      !window.confirm(
        saving
          ? "Still saving. Leave anyway? You won't see whether it worked."
          : "Leave without saving? Your changes will be lost.",
      ),
  );
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  return () => {
    saved.current = true;
  };
}
