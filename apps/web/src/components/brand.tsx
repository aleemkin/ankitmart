import { cn } from "@/lib/utils.ts";

/**
 * The shop's logo. The cart tile comes from the shop's own logo (public/brand/mark.png); the
 * name is set in Montserrat the way the logo sets it: "Ankit" heavy, "mart" lighter.
 * White by default, for the orange signboard and the dark footer; `dark` for light backgrounds.
 */
export function Brand({
  className,
  markClassName,
  label,
  tone = "light",
}: {
  className?: string;
  markClassName?: string;
  /** Shown after the name, such as "Admin". */
  label?: string;
  tone?: "light" | "dark";
}) {
  return (
    <span
      className={cn(
        "flex items-center gap-2.5",
        tone === "light" ? "text-white" : "text-foreground",
        className,
      )}
    >
      <BrandMark className={markClassName} />
      <span className="flex items-baseline gap-2 font-brand leading-none">
        <span className="text-[1.375rem] tracking-[-0.01em]">
          <span className="font-extrabold">Ankit</span>
          <span className={cn("font-medium", tone === "dark" && "text-[#b84c00]")}>mart</span>
        </span>
        {label && <span className="text-sm font-semibold">{label}</span>}
      </span>
    </span>
  );
}

/** Just the cart tile. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <img
      src="/brand/mark.png"
      alt=""
      width={187}
      height={144}
      decoding="async"
      className={cn("h-9 w-auto shrink-0", className)}
    />
  );
}
