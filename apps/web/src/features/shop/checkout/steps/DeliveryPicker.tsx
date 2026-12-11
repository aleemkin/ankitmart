import { Zap } from "lucide-react";
import type { DeliveryChoice, DeliveryOptions } from "#shared";
import { formatPaise } from "#shared";
import { Notice } from "@/components/states.tsx";
import { formatDay } from "@/lib/format.ts";
import { cn } from "@/lib/utils.ts";
import { Choice } from "./Step.tsx";

export function DeliveryPicker({
  options,
  value,
  onChange,
}: {
  options: DeliveryOptions;
  value: DeliveryChoice | undefined;
  onChange: (choice: DeliveryChoice) => void;
}) {
  const hasSlots = options.days.some((d) => d.slots.length > 0);
  if (!hasSlots && !options.express.enabled) {
    return (
      <Notice tone="warning">
        There are no delivery times left right now. Please check back later.
      </Notice>
    );
  }
  return (
    <div className="grid gap-4">
      {options.express.enabled && (
        <Choice
          name="delivery"
          checked={value?.type === "express"}
          onSelect={() => onChange({ type: "express" })}
          icon={<Zap className="size-5" aria-hidden />}
          title="Express delivery"
          detail="As soon as possible, today"
          trailing={`+${formatPaise(options.express.fee)}`}
        />
      )}
      {options.days.map((day) =>
        day.slots.length === 0 ? null : (
          <fieldset key={day.date} className="grid gap-2">
            <legend className="mb-2 text-sm font-semibold text-muted-foreground">
              {day.label}, {formatDay(day.date)}
            </legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {day.slots.map((slot) => {
                const checked =
                  value?.type === "slot" && value.slotId === slot.id && value.date === day.date;
                return (
                  <label
                    key={slot.id}
                    className={cn(
                      "flex min-h-12 cursor-pointer items-center justify-center rounded-lg border-2 bg-card px-2 text-center text-sm font-semibold transition-colors has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50",
                      checked
                        ? "border-primary bg-secondary text-secondary-foreground"
                        : "border-border hover:border-primary/40",
                    )}
                  >
                    <input
                      type="radio"
                      name="delivery"
                      className="sr-only"
                      checked={checked}
                      onChange={() => onChange({ type: "slot", slotId: slot.id, date: day.date })}
                    />
                    {slot.label}
                  </label>
                );
              })}
            </div>
          </fieldset>
        ),
      )}
    </div>
  );
}

export function isStillOffered(choice: DeliveryChoice, options: DeliveryOptions): boolean {
  if (choice.type === "express") return options.express.enabled;
  return options.days.some(
    (d) => d.date === choice.date && d.slots.some((s) => s.id === choice.slotId),
  );
}

export function firstChoice(options: DeliveryOptions): DeliveryChoice | undefined {
  for (const day of options.days) {
    const slot = day.slots[0];
    if (slot) return { type: "slot", slotId: slot.id, date: day.date };
  }
  return options.express.enabled ? { type: "express" } : undefined;
}
