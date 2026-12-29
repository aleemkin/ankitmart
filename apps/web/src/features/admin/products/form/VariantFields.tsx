import type { UseFormReturn } from "react-hook-form";
import type { Variant } from "#shared";
import { Field } from "@/components/field.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { discountPercent } from "@/lib/format.ts";
import { parseRupees } from "../../ui.tsx";
import type { Values } from "./form-values.ts";
import { StockControl } from "./StockControl.tsx";

/**
 * One size of the product. A saved size (`variant`) shows its live stock control; a new one
 * asks for its starting stock and can be removed until it's saved.
 */
export function VariantFields({
  form,
  index,
  variant,
  productId,
  onRemove,
}: {
  form: UseFormReturn<Values>;
  index: number;
  variant: Variant | undefined;
  productId: string;
  onRemove?: () => void;
}) {
  const { register, watch, setValue, formState } = form;
  const errors = formState.errors.variants?.[index];
  const mrp = parseRupees(watch(`variants.${index}.mrp`));
  const price = parseRupees(watch(`variants.${index}.price`));
  const off = mrp && price !== null ? discountPercent(price, mrp) : 0;
  const renamed = variant && watch(`variants.${index}.label`).trim() !== variant.label;

  return (
    <fieldset className="grid gap-3 rounded-lg border p-3">
      <legend className="sr-only">Size {index + 1}</legend>
      <div className="grid grid-cols-2 items-start gap-3 sm:grid-cols-[1fr_8rem_8rem]">
        <Field
          label="Size"
          className="col-span-2 sm:col-span-1"
          error={errors?.label?.message}
          {...(renamed && {
            hint: "This also changes it in customers' carts. For a different size, add a new one and switch this one off.",
          })}
        >
          <Input placeholder="500 g" maxLength={30} {...register(`variants.${index}.label`)} />
        </Field>
        <Field label="MRP (₹)" error={errors?.mrp?.message}>
          <Input inputMode="decimal" {...register(`variants.${index}.mrp`)} />
        </Field>
        <Field
          label="Price (₹)"
          error={errors?.price?.message}
          {...(off > 0 && { hint: `${off}% off` })}
        >
          <Input inputMode="decimal" {...register(`variants.${index}.price`)} />
        </Field>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {variant ? (
          <StockControl productId={productId} variant={variant} />
        ) : (
          <Field label="Starting stock" className="w-36" error={errors?.stock?.message}>
            <Input inputMode="numeric" {...register(`variants.${index}.stock`)} />
          </Field>
        )}
        <div className="flex items-center gap-2">
          <Switch
            id={`variant-active-${index}`}
            checked={watch(`variants.${index}.isActive`)}
            onCheckedChange={(on) =>
              setValue(`variants.${index}.isActive`, on, { shouldDirty: true })
            }
          />
          <Label htmlFor={`variant-active-${index}`}>Sell this size</Label>
          {onRemove && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-destructive"
              onClick={onRemove}
            >
              Remove
            </Button>
          )}
        </div>
      </div>
    </fieldset>
  );
}
