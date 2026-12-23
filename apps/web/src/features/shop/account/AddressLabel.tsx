import { useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import type { z } from "zod";
import type { AddressInput } from "#shared";
import { Field } from "@/components/field.tsx";
import { Input } from "@/components/ui/input.tsx";
import { cn } from "@/lib/utils.ts";

export type FormIn = z.input<typeof AddressInput>;
export type FormOut = z.output<typeof AddressInput>;

/** "Save as" on the address form: Home, Work, or a name the customer types. */
export function AddressLabel({ form }: { form: UseFormReturn<FormIn, unknown, FormOut> }) {
  const { register, setValue, watch, formState } = form;
  const label = watch("label");
  // Kept apart from the text, so that "Home 2" can be typed without the box closing at "Home".
  const [other, setOther] = useState(!["Home", "Work"].includes(label));

  const choose = (option: string) => {
    if (option !== "Other") {
      setOther(false);
      setValue("label", option, { shouldValidate: true });
    } else if (!other) {
      setOther(true);
      setValue("label", ""); // not validated yet, so no error shows before they type
    }
  };

  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-sm font-semibold">Save as</legend>
      <div className="flex flex-wrap gap-2">
        {["Home", "Work", "Other"].map((option) => {
          const pressed = option === "Other" ? other : !other && label === option;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={pressed}
              onClick={() => choose(option)}
              className={cn(
                "h-10 rounded-full border-2 px-4 text-sm font-semibold transition-colors",
                pressed
                  ? "border-primary bg-secondary text-secondary-foreground"
                  : "border-border bg-card",
              )}
            >
              {option}
            </button>
          );
        })}
      </div>
      {other && (
        <Field label="Name for this address" error={formState.errors.label?.message}>
          <Input maxLength={30} {...register("label")} />
        </Field>
      )}
    </fieldset>
  );
}
