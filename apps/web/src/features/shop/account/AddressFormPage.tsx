import { zodResolver } from "@hookform/resolvers/zod";
import { lazy, Suspense, useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { toast } from "sonner";
import type { z } from "zod";
import { AddressInput, type LatLng } from "#shared";
import { applyFieldErrors, Field } from "@/components/field.tsx";
import { Page, PageHeader } from "@/components/page.tsx";
import { PrefixedInput } from "@/components/prefixed-input.tsx";
import { LoadError, Notice, PageSpinner } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { problemOf } from "@/lib/api.ts";
import { env } from "@/lib/env.ts";
import { cn } from "@/lib/utils.ts";
import { safeNext } from "../auth/next.ts";
import { deliveryLocation } from "../location/location.ts";
import { checkPincode } from "../location/queries.ts";
import { useMe } from "../queries.ts";
import { useAddresses, useSaveAddress } from "./queries.ts";

const AddressMap = lazy(() => import("./AddressMap.tsx"));

type FormIn = z.input<typeof AddressInput>;
type FormOut = z.output<typeof AddressInput>;
const LABELS = ["Home", "Work", "Other"];

export function AddressFormPage() {
  const { id } = useParams();
  const addresses = useAddresses();
  const me = useMe();
  if (addresses.isPending || me.isPending) return <PageSpinner />;
  if (addresses.isError)
    return <LoadError error={addresses.error} onRetry={() => void addresses.refetch()} />;

  const existing = id ? addresses.data.items.find((a) => a.id === id) : undefined;
  if (id && !existing) return <LoadError error={new Error("This address was not found.")} />;

  const defaults: FormIn = existing
    ? { ...existing, landmark: existing.landmark ?? "" }
    : {
        label: "Home",
        name: me.data?.name ?? "",
        phone: me.data?.phone ?? "",
        line1: "",
        landmark: "",
        pincode: deliveryLocation.get()?.pincode ?? "",
        location: env.mapCenter,
        isDefault: addresses.data.items.length === 0,
      };
  return <AddressForm id={id} defaults={defaults} isNew={!existing} />;
}

function AddressForm({
  id,
  defaults,
  isNew,
}: {
  id: string | undefined;
  defaults: FormIn;
  isNew: boolean;
}) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const save = useSaveAddress(id);
  // A new address needs the pin placed on purpose, not left where the map opened.
  const [pinPlaced, setPinPlaced] = useState(!isNew);
  const [pinError, setPinError] = useState<string>();
  const [pincodeNote, setPincodeNote] = useState<string>();

  const form = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(AddressInput),
    defaultValues: defaults,
  });
  const { register, handleSubmit, setValue, watch, control, setError, formState } = form;
  const errors = formState.errors;
  const label = watch("label");

  const pincode = watch("pincode");
  useEffect(() => {
    setPincodeNote(undefined);
    if (!/^[1-9]\d{5}$/.test(pincode)) return;
    let current = true;
    checkPincode(pincode)
      .then(
        (r) =>
          current &&
          !r.serviceable &&
          setPincodeNote(`We don't deliver to ${pincode} yet. You can still save this address.`),
      )
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [pincode]);

  const onSubmit = handleSubmit((values) => {
    if (!pinPlaced) {
      setPinError("Move the map so the pin is on your door, or use your current location");
      return;
    }
    save.mutate(
      { ...values, ...(values.landmark ? {} : { landmark: undefined }) },
      {
        onSuccess: () => {
          toast.success(isNew ? "Address saved" : "Address updated");
          navigate(safeNext(params.get("next"), "/account"), { replace: true });
        },
        onError: (error) => {
          const problem = problemOf(error);
          if (!applyFieldErrors(problem.issues, setError)) toast.error(problem.message);
        },
      },
    );
  });

  return (
    <Page narrow>
      <PageHeader title={isNew ? "Add address" : "Edit address"} back="/account" />
      <form onSubmit={(e) => void onSubmit(e)} className="grid gap-5" noValidate>
        <div className="grid gap-2">
          <Label className="text-sm font-semibold">Pin your door on the map</Label>
          <Suspense fallback={<Skeleton className="h-64 rounded-xl md:h-80" />}>
            <Controller
              control={control}
              name="location"
              render={({ field }) => (
                <AddressMap
                  value={field.value as LatLng}
                  onChange={(position) => {
                    field.onChange(position);
                    setPinPlaced(true);
                    setPinError(undefined);
                  }}
                />
              )}
            />
          </Suspense>
          {pinError ? (
            <p role="alert" className="text-sm font-medium text-destructive">
              {pinError}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">This helps us find you quickly.</p>
          )}
        </div>

        <Field label="House / flat, building, street" error={errors.line1?.message}>
          <Input autoComplete="street-address" maxLength={200} {...register("line1")} />
        </Field>
        <Field label="Landmark" optional error={errors.landmark?.message}>
          <Input
            maxLength={100}
            placeholder="Near the temple, opposite the school…"
            {...register("landmark")}
          />
        </Field>
        <Field label="Pincode" error={errors.pincode?.message}>
          <Input
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={6}
            {...register("pincode")}
          />
        </Field>
        {pincodeNote && <Notice tone="warning">{pincodeNote}</Notice>}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name of the person receiving" error={errors.name?.message}>
            <Input autoComplete="name" maxLength={60} {...register("name")} />
          </Field>
          <Controller
            control={control}
            name="phone"
            render={({ field }) => (
              <Field label="Their mobile number" error={errors.phone?.message}>
                <PrefixedInput
                  prefix="+91"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={10}
                  value={field.value.replace(/^\+91/, "")}
                  onChange={(e) =>
                    field.onChange(`+91${e.target.value.replace(/\D/g, "").slice(0, 10)}`)
                  }
                  onBlur={field.onBlur}
                />
              </Field>
            )}
          />
        </div>

        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-semibold">Save as</legend>
          <div className="flex flex-wrap gap-2">
            {LABELS.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={label === option}
                onClick={() => setValue("label", option, { shouldValidate: true })}
                className={cn(
                  "h-10 rounded-full border-2 px-4 text-sm font-semibold transition-colors",
                  label === option
                    ? "border-primary bg-secondary text-secondary-foreground"
                    : "border-border bg-card",
                )}
              >
                {option}
              </button>
            ))}
          </div>
          {!LABELS.slice(0, 2).includes(label) && (
            <Field label="Name for this address" error={errors.label?.message}>
              <Input maxLength={30} {...register("label")} />
            </Field>
          )}
        </fieldset>

        {(isNew ? true : !defaults.isDefault) && (
          <Controller
            control={control}
            name="isDefault"
            render={({ field }) => (
              <div className="flex min-h-11 items-center gap-3">
                <Checkbox
                  id="address-default"
                  checked={Boolean(field.value)}
                  onCheckedChange={(v) => field.onChange(v === true)}
                />
                <Label htmlFor="address-default" className="text-base font-normal">
                  Use this address by default
                </Label>
              </div>
            )}
          />
        )}

        <Button type="submit" size="lg" disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Save address"}
        </Button>
      </form>
    </Page>
  );
}
