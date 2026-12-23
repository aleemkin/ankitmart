import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input.tsx";
import { cn } from "@/lib/utils.ts";

/**
 * An Indian mobile number: a fixed "+91" and 10 digits. The value includes the "+91", as the API
 * wants it, or is "" while there are no digits. `Field`'s id and aria props go to the input.
 */
export function PhoneInput({
  value,
  onChange,
  className,
  ...props
}: Omit<ComponentProps<"input">, "value" | "onChange"> & {
  value: string;
  onChange: (phone: string) => void;
}) {
  return (
    <div className="flex">
      <span
        aria-hidden
        className="flex h-11 items-center rounded-l-lg border border-r-0 border-input bg-muted px-3 font-semibold text-muted-foreground"
      >
        +91
      </span>
      <Input
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        className={cn("rounded-l-none", className)}
        value={value.replace(/^\+91/, "")}
        onChange={(e) => {
          // Autofill and pasted numbers can bring +91, 91 or 0 in front, or spaces, along.
          const digits = e.target.value
            .replace(/^\s*\+91/, "")
            .replace(/\D/g, "")
            .replace(/^(?:0|91)(?=\d{10}$)/, "")
            .slice(0, 10);
          onChange(digits && `+91${digits}`);
        }}
        {...props}
      />
    </div>
  );
}
