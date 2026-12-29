import { useState } from "react";
import { toast } from "sonner";
import { MAX_STOCK, type Variant } from "#shared";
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
  // The stock on screen when the units were typed. It's sent along, so that a second tap after a
  // lost answer is refused instead of adding the units twice, also once the new stock is shown.
  const [seen, setSeen] = useState(variant.stock);
  const type = (text: string) => {
    if (!units) setSeen(variant.stock);
    setUnits(text.replace(/\D/g, ""));
  };
  const amount = Number(units);
  const valid = Number.isInteger(amount) && amount > 0;
  const tooMany = amount > MAX_STOCK;
  const run = (body: { change: number; expectedStock: number } | { setToZero: true }) =>
    adjust.mutate(
      { variantId: variant.id, ...body },
      {
        onSuccess: (result) => {
          toast.success(`${variant.label}: ${result.stock} in stock`);
          setUnits("");
          setOpen(false);
        },
        // The stock is another one by now, so the units have to be thought over.
        onError: (problem) => problem.code === "CONFLICT" && setUnits(""),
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
          <Field
            label="Units"
            error={tooMany ? "You can add at most 10,000 units at a time" : undefined}
          >
            <Input
              inputMode="numeric"
              autoFocus
              value={units}
              onChange={(e) => type(e.target.value)}
            />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              disabled={!valid || tooMany || adjust.isPending}
              onClick={() => run({ change: amount, expectedStock: seen })}
            >
              Add {valid ? amount : ""}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={!valid || adjust.isPending}
              onClick={() => run({ change: -amount, expectedStock: seen })}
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
