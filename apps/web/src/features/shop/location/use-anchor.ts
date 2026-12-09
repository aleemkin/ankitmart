import { useLayoutEffect, useState } from "react";

/**
 * Where the picker sits on wide screens, like Blinkit: just under the header's location, its
 * left edge starting from the middle of the logo.
 * On phones it stays centred near the top.
 */
export function useAnchor(open: boolean) {
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const button = document.querySelector("[data-location-button]");
      if (!button || !matchMedia("(min-width: 768px)").matches) return setPosition(null);
      const rect = button.getBoundingClientRect();
      const logo = document.querySelector("[data-brand-link]")?.getBoundingClientRect();
      const start = logo ? logo.left + logo.width / 2 : rect.left;
      const width = Math.min(448, innerWidth - 32);
      setPosition({
        left: Math.max(16, Math.min(start, innerWidth - width - 16)),
        top: Math.max(16, rect.bottom + 10),
      });
    };
    place();
    addEventListener("resize", place);
    return () => removeEventListener("resize", place);
  }, [open]);
  return position;
}
