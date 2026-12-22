import { Field } from "@/components/field.tsx";

/** Which place a category or banner has in its list. The API moves the others to make room. */
export function PositionField({
  value,
  count,
  onChange,
  error,
}: {
  /** Counted from 0. */
  value: number;
  /** How many places there are, with this one. */
  count: number;
  onChange: (position: number) => void;
  error: string | undefined;
}) {
  return (
    <Field label="Position" hint="The others move to make room." error={error}>
      <select
        className="h-11 w-36 rounded-lg border border-input bg-card px-3 focus-ring"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      >
        {Array.from({ length: count }, (_, place) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the place is what identifies it
          <option key={place} value={place}>
            {place + 1}
            {place === 0 ? " (first)" : place === count - 1 ? " (last)" : ""}
          </option>
        ))}
      </select>
    </Field>
  );
}
