import { CalendarDays, X } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";

/**
 * A date that can be left out. Without one it says what that means, such as "No end date", because
 * an empty date box only shows "mm/dd/yyyy". Tapping it starts from the date that's most likely.
 */
export function DateInput({
  value,
  onChange,
  empty,
  suggest,
  ...field
}: {
  value: string;
  onChange: (date: string) => void;
  empty: string;
  suggest: string;
  /** Given by Field. */
  id?: string;
}) {
  if (!value) {
    return (
      <Button
        {...field}
        type="button"
        variant="outline"
        className="w-full justify-start bg-card px-3 font-normal"
        onClick={() => onChange(suggest)}
      >
        <CalendarDays className="size-4 text-muted-foreground" aria-hidden />
        {empty}
      </Button>
    );
  }
  return (
    <div className="flex items-center gap-1">
      <Input
        {...field}
        type="date"
        className="min-w-0 flex-1"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={empty}
        onClick={() => onChange("")}
      >
        <X className="size-4" aria-hidden />
      </Button>
    </div>
  );
}
