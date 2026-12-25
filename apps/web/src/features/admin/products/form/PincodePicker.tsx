import { Link } from "react-router";
import type { Pincode } from "#shared";
import { Panel } from "@/components/page.tsx";
import { Notice } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Label } from "@/components/ui/label.tsx";

/** The pincodes a product is sold in, with buttons to tick all or none. */
export function PincodePicker({
  pincodes,
  value,
  onChange,
  error,
}: {
  pincodes: Pincode[];
  value: string[];
  onChange: (codes: string[]) => void;
  error: string | undefined;
}) {
  return (
    <Panel
      title="Where it's sold"
      actions={
        <div className="flex gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onChange(pincodes.map((p) => p.code))}
          >
            All
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange([])}>
            None
          </Button>
        </div>
      }
    >
      {pincodes.length === 0 && (
        <Notice tone="warning">
          Add the pincodes you deliver to first.{" "}
          <Link to="/admin/pincodes" className="font-semibold underline">
            Pincodes
          </Link>
        </Notice>
      )}
      <div className="grid gap-1 sm:grid-cols-2">
        {pincodes.map((p) => (
          <div key={p.code} className="flex min-h-11 items-center gap-3">
            <Checkbox
              id={`pin-${p.code}`}
              checked={value.includes(p.code)}
              onCheckedChange={(on) =>
                onChange(on ? [...value, p.code] : value.filter((c) => c !== p.code))
              }
            />
            <Label htmlFor={`pin-${p.code}`} className="text-base font-normal">
              <span className="tabular font-semibold">{p.code}</span> {p.area}
              {!p.isActive && <span className="text-muted-foreground"> (switched off)</span>}
            </Label>
          </div>
        ))}
      </div>
      {error && (
        <p data-error className="mt-1 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </Panel>
  );
}
