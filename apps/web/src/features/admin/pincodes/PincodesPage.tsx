import { MapPin, MapPinCheck, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { CreatePincodeBody, NEAR_KM, type Pincode, UpdatePincodeBody } from "#shared";
import { Field } from "@/components/field.tsx";
import { EmptyState, Notice, QueryState } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { apiErrors, issuesOf, useErrors } from "../form/form-errors.ts";
import { useChanged } from "../form/unsaved.ts";
import { AdminPage, FormDialog, LIST } from "../ui.tsx";
import { PinDialog } from "./PinDialog.tsx";
import { useAdminPincodes, useCreatePincode, useUpdatePincode } from "./queries.ts";

export function PincodesPage() {
  const query = useAdminPincodes();
  const update = useUpdatePincode();
  const [adding, setAdding] = useState(false);
  const [renaming, setRenaming] = useState<Pincode | null>(null);
  const [pinning, setPinning] = useState<Pincode | null>(null);
  const items = query.data?.items ?? [];

  return (
    <AdminPage
      title="Pincodes"
      subtitle={`The areas you deliver to. Pin the middle of each one on the map: Detect my location uses it, and addresses more than ${NEAR_KM} km from it are refused. Switch one off to stop taking orders there; it's never deleted.`}
      actions={
        <Button onClick={() => setAdding(true)}>
          <Plus className="size-5" aria-hidden />
          Add pincode
        </Button>
      }
    >
      {query.data && !items.some((p) => p.isActive) && (
        <Notice tone="warning">No pincode is on, so customers can't see products or order.</Notice>
      )}
      <QueryState query={query}>
        {items.length === 0 ? (
          <EmptyState icon={MapPin} art="location" title="No pincodes yet">
            Add the pincodes you deliver to, so customers there can order.
          </EmptyState>
        ) : (
          <ul className={LIST}>
            {items.map((p) => (
              <li key={p.code} className="flex flex-wrap items-center gap-x-3 gap-y-1 p-3">
                <div className="min-w-0 flex-1">
                  <p className="tabular font-semibold">{p.code}</p>
                  <p className="text-sm text-muted-foreground">{p.area}</p>
                  {!p.pin && (
                    <p className="text-xs font-semibold text-offer">
                      Not on the map: "Detect my location" can't find it
                    </p>
                  )}
                </div>
                <Button variant="ghost" size="sm" onClick={() => setPinning(p)}>
                  {p.pin ? (
                    <MapPinCheck className="size-4 text-primary" aria-hidden />
                  ) : (
                    <MapPin className="size-4" aria-hidden />
                  )}
                  {p.pin ? "Move pin" : "Pin on map"}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setRenaming(p)}>
                  Rename
                </Button>
                <Switch
                  aria-label={`Deliver to ${p.code}`}
                  checked={p.isActive}
                  disabled={update.isPending}
                  onCheckedChange={(on) =>
                    update.mutate(
                      { code: p.code, isActive: on },
                      {
                        onSuccess: () =>
                          toast.success(
                            on
                              ? `Delivering to ${p.code}`
                              : `No new orders with pincode ${p.code}. Orders already placed still need delivering.`,
                          ),
                      },
                    )
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </QueryState>
      {adding && <AddPincodeDialog onClose={() => setAdding(false)} />}
      {renaming && <RenameDialog pincode={renaming} onClose={() => setRenaming(null)} />}
      {pinning && <PinDialog pincode={pinning} pincodes={items} onClose={() => setPinning(null)} />}
    </AdminPage>
  );
}

function AddPincodeDialog({ onClose }: { onClose: () => void }) {
  const create = useCreatePincode();
  const [code, setCode] = useState("");
  const [area, setArea] = useState("");
  const [toAll, setToAll] = useState("all");
  const { errors, setErrors, clear } = useErrors();
  const dirty = useChanged([code, area, toAll]);

  const submit = () => {
    const parsed = CreatePincodeBody.safeParse({ code, area, addToAllProducts: toAll === "all" });
    if (!parsed.success) return setErrors(issuesOf(parsed.error));
    create.mutate(parsed.data, {
      onSuccess: () => {
        toast.success(`Pincode ${code} added`);
        onClose();
      },
      onError: (e) => setErrors(apiErrors(e)),
    });
  };

  return (
    <FormDialog
      title="Add pincode"
      error={errors.form}
      saving={create.isPending}
      dirty={dirty}
      save="Add pincode"
      onSubmit={submit}
      onClose={onClose}
    >
      <Field
        label="Pincode"
        hint="Check it: it can't be changed or deleted later, only switched off."
        error={errors.code}
      >
        <Input
          inputMode="numeric"
          maxLength={6}
          value={code}
          onChange={(e) => {
            setCode(e.target.value.replace(/\D/g, ""));
            clear("code");
          }}
          autoFocus
        />
      </Field>
      <Field label="Area name" error={errors.area}>
        <Input
          maxLength={60}
          placeholder="Such as Fort"
          value={area}
          onChange={(e) => {
            setArea(e.target.value);
            clear("area");
          }}
        />
      </Field>
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-semibold">Products sold here</legend>
        <RadioGroup value={toAll} onValueChange={setToAll}>
          <div className="flex items-center gap-3">
            <RadioGroupItem id="pin-all" value="all" />
            <Label htmlFor="pin-all" className="text-base font-normal">
              All products
            </Label>
          </div>
          <div className="flex items-center gap-3">
            <RadioGroupItem id="pin-none" value="none" />
            <Label htmlFor="pin-none" className="text-base font-normal">
              None for now (customers there see an empty shop until you add products)
            </Label>
          </div>
        </RadioGroup>
      </fieldset>
    </FormDialog>
  );
}

function RenameDialog({ pincode, onClose }: { pincode: Pincode; onClose: () => void }) {
  const update = useUpdatePincode();
  const [area, setArea] = useState(pincode.area);
  const [error, setError] = useState<string>();
  const dirty = useChanged([area]);
  const submit = () => {
    const parsed = UpdatePincodeBody.safeParse({ area });
    if (!parsed.success) return setError(issuesOf(parsed.error).area);
    update.mutate({ code: pincode.code, ...parsed.data }, { onSuccess: onClose });
  };
  return (
    <FormDialog
      title={`Rename ${pincode.code}`}
      description='Customers see this name, such as "Delivering to Fort".'
      saving={update.isPending}
      dirty={dirty}
      onSubmit={submit}
      onClose={onClose}
      className="max-w-sm"
    >
      <Field label="Area name" error={error}>
        <Input
          maxLength={60}
          value={area}
          onChange={(e) => {
            setArea(e.target.value);
            setError(undefined);
          }}
          autoFocus
        />
      </Field>
    </FormDialog>
  );
}
