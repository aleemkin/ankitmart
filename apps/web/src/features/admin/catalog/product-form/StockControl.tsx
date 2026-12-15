import { useState } from "react";
import { toast } from "sonner";
import type { Variant } from "#shared";
import { Field } from "@/components/field.tsx";
import { Button } from "@/components/ui/button.tsx";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx";
import { Input } from "@/components/ui/input.tsx";
import { useAdjustStock } from "../queries.ts";

/** Stock is changed separately from the form, by adding or removing units. */
export function StockControl({ productId, variant }: { productId: string; variant: Variant }) {
  const adjust = useAdjustStock(productId);
  const [open, setOpen] = useState(false);
  const [units, setUnits] = useState("");
  const amount = Number(units);
  const valid = Number.isInteger(amount) && amount > 0;
  const run = (body: { change: number } | { setToZero: true }) =>
    adjust.mutate(
      { variantId: variant.id, ...body },
      {
        onSuccess: (result) => {
          toast.success(`${variant.label}: ${result.stock} in stock`);
          setUnits("");
          setOpen(false);
        },
      },
    );

  return (
    <div className="flex items-center gap-3">
      <p className="text-sm">
        In stock: <span className="tabular text-base font-bold">{variant.stock}</span>
      </p>
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        Change stock
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Stock of {variant.label}</DialogTitle>
            <DialogDescription>
              {variant.stock} can be ordered now. Units already in orders aren't counted, and can't
              be removed here.
            </DialogDescription>
          </DialogHeader>
          <Field label="Units">
            <Input
              inputMode="numeric"
              autoFocus
              value={units}
              onChange={(e) => setUnits(e.target.value.replace(/\D/g, ""))}
            />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              disabled={!valid || adjust.isPending}
              onClick={() => run({ change: amount })}
            >
              Add {valid ? amount : ""}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={!valid || adjust.isPending}
              onClick={() => run({ change: -amount })}
            >
              Remove {valid ? amount : ""}
            </Button>
          </div>
          <Button
            type="button"
            variant="ghost"
            className="text-destructive"
            disabled={adjust.isPending || variant.stock === 0}
            onClick={() => run({ setToZero: true })}
          >
            Set to 0 (sold out)
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
