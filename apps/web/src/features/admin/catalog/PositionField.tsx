import { Field } from "@/components/field.tsx";
import { Input } from "@/components/ui/input.tsx";

/** Where a category or banner comes in its list. */
export function PositionField({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  error: string | undefined;
}) {
  return (
    <Field label="Position" hint="Lower numbers come first." error={error}>
      <Input
        inputMode="numeric"
        className="w-24"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[^\d-]/g, ""))}
      />
    </Field>
  );
}
