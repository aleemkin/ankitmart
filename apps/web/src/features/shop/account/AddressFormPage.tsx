import { zodResolver } from "@hookform/resolvers/zod";
import { MapPinPlus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { toast } from "sonner";
import { AddressInput, type LatLng, PincodeCode } from "#shared";
import { applyFieldErrors, Field } from "@/components/field.tsx";
import { Page, PageHeader } from "@/components/page.tsx";
import { PhoneInput } from "@/components/phone-input.tsx";
import { EmptyState, Notice, PageSpinner, QueryState } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { problemOf } from "@/lib/api.ts";
import { env } from "@/lib/env.ts";
import { safeNext } from "../auth/next.ts";
import { deliveryLocation } from "../location/location.ts";
import { checkPincode, useServedAreas } from "../location/queries.ts";
import { useMe } from "../queries.ts";
import { AddressLabel, type FormIn, type FormOut } from "./AddressLabel.tsx";
import { addressDraft, forgetAddressDraft, useKeepDraft } from "./address-draft.ts";
import { DoorMap } from "./DoorMap.tsx";
import { useAddresses, useSaveAddress } from "./queries.ts";

export function AddressFormPage() {
  const { id } = useParams();
  const addresses = useAddresses();
  const me = useMe();
  const areas = useServedAreas();
  if (!addresses.data) return <QueryState query={addresses} />;
  if (me.isPending) return <PageSpinner />;

  const existing = id ? addresses.data.items.find((a) => a.id === id) : undefined;
  if (id && !existing) {
    return (
      <EmptyState
        pageTitle
        icon={MapPinPlus}
        title="Address not found"
        action={
          <Button asChild>
            <Link to="/account">Your account</Link>
          </Button>
        }
      >
        It may have been deleted.
      </EmptyState>
    );
  }
  // A new address opens the map at the chosen area. If the areas can't load, carry on without.
  if (!id && areas.isPending) return <PageSpinner />;

  const chosen = deliveryLocation.get()?.pincode;
  const area = areas.data?.items.find((a) => a.code === chosen);

  const defaults: FormIn = existing
    ? { ...existing, landmark: existing.landmark ?? "" }
    : {
        label: "Home",
        name: me.data?.name ?? "",
        phone: me.data?.phone ?? "",
        line1: "",
        landmark: "",
        pincode: chosen ?? "",
        location: area?.pin ?? env.mapCenter,
        isDefault: addresses.data.items.length === 0,
      };
  return <AddressForm id={id} userId={me.data?.id} defaults={defaults} />;
}

interface FormProps {
  id: string | undefined;
  userId: string | undefined;
  defaults: FormIn;
}

function AddressForm({ id, userId, defaults }: FormProps) {
  const isNew = !id;
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const save = useSaveAddress(id);
  const [draft] = useState(() => addressDraft(userId, id));
  // A new address needs the pin placed on purpose, not left where the map opened.
  const [pinPlaced, setPinPlaced] = useState(draft?.pinPlaced ?? !isNew);
  // A first address is the default anyway. Kept, because `defaults` changes while saving.
  const [isFirst] = useState(defaults.isDefault);
  const [pinError, setPinError] = useState<string>();
  const mapBlock = useRef<HTMLDivElement>(null);
  // An error about the pin is under the map, which is often off screen from the Save button.
  const showMap = () => mapBlock.current?.scrollIntoView?.({ block: "center" });
  const [pincodeNote, setPincodeNote] = useState<string>();

  const form = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(AddressInput),
    defaultValues: draft?.values ?? defaults,
  });
  const { register, handleSubmit, watch, control, setError, clearErrors, formState } = form;
  const { errors, isDirty } = formState;

  useKeepDraft(() =>
    userId && (isDirty || draft)
      ? { userId, ...(id && { addressId: id }), values: form.getValues(), pinPlaced }
      : undefined,
  );

  const pinMistake = pinError ?? errors.location?.message;
  const pincode = watch("pincode");
  useEffect(() => {
    setPincodeNote(undefined);
    if (!PincodeCode.safeParse(pincode).success) return;
    let current = true;
    checkPincode(pincode)
      .then(
        (r) =>
          current &&
          !r.serviceable &&
          setPincodeNote(
            `We're not delivering to ${pincode} right now. You can still save this address.`,
          ),
      )
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [pincode]);

  const onSubmit = handleSubmit((values) => {
    if (!pinPlaced) {
      setPinError("Move the map so the pin is on your door, or use your current location");
      showMap();
      return;
    }
    // An empty landmark is sent too: left out, the API would keep the old one.
    save.mutate(values, {
      onSuccess: (address) => {
        forgetAddressDraft();
        toast.success(isNew ? "Address saved" : "Address updated");
        navigate(safeNext(params.get("next"), "/account"), {
          replace: true,
          // Checkout then delivers to the address that was just added for it.
          state: { addressId: address.id },
        });
      },
      onError: (error) => {
        const problem = problemOf(error);
        if (!applyFieldErrors(problem.issues, setError)) toast.error(problem.message);
        if (problem.issues.some((issue) => issue.path === "location")) showMap();
      },
    });
  });

  return (
    <Page narrow>
      <PageHeader title={isNew ? "Add address" : "Edit address"} back="/account" />
      <form onSubmit={(e) => void onSubmit(e)} className="grid gap-5" noValidate>
        <div ref={mapBlock} className="grid gap-2">
          <Label className="text-sm font-semibold">Pin your door on the map</Label>
          <Controller
            control={control}
            name="location"
            render={({ field }) => (
              <DoorMap
                value={field.value as LatLng}
                onChange={(position) => {
                  field.onChange(position);
                  setPinPlaced(true);
                  setPinError(undefined);
                }}
                door={{
                  unlock: isNew ? "Set the pin on the map" : "Move the pin",
                  onRough: () => setPinPlaced(false),
                }}
              />
            )}
          />
          {pinMistake ? (
            <p role="alert" className="text-sm font-medium text-destructive">
              {pinMistake}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              Tap the button on the map, then move the map until the pin is on your door.
            </p>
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
            // The pin may be right for the new pincode.
            {...register("pincode", { onChange: () => clearErrors("location") })}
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
                <PhoneInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} />
              </Field>
            )}
          />
        </div>

        <AddressLabel form={form} />

        {!isFirst && (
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

        {!isNew && (
          <p className="text-sm text-muted-foreground">
            Orders you've already placed keep the old address.
          </p>
        )}
        <Button type="submit" size="lg" disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Save address"}
        </Button>
      </form>
    </Page>
  );
}
