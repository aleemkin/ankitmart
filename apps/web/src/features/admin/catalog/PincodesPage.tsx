import { MapPin, MapPinCheck, Plus } from "lucide-react";
import { type FormEvent, lazy, Suspense, useState } from "react";
import { toast } from "sonner";
import { CreatePincodeBody, type LatLng, type Pincode } from "#shared";
import { Field } from "@/components/field.tsx";
import { EmptyState, LoadError, Notice, PageSpinner } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { env } from "@/lib/env.ts";
import { apiErrors, type Errors, issuesOf } from "../form-errors.ts";
import { AdminPage } from "../ui.tsx";
import { useAdminPincodes, useCreatePincode, useUpdatePincode } from "./queries.ts";

// The same free OpenStreetMap picker customers use for their address, loaded only when opened.
const AddressMap = lazy(() => import("../../shop/account/AddressMap.tsx"));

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
      subtitle="The areas you deliver to. Pin each one on the map so customers can find it with Detect my location. Switch one off to stop taking orders there; it's never deleted."
      actions={
        <Button onClick={() => setAdding(true)}>
          <Plus className="size-5" aria-hidden />
          Add pincode
        </Button>
      }
    >
      {query.isPending ? (
        <PageSpinner />
      ) : query.isError ? (
        <LoadError error={query.error} onRetry={() => void query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState icon={MapPin} art="location" title="No pincodes yet">
          Add the pincodes you deliver to, so customers there can order.
        </EmptyState>
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border bg-card">
          {items.map((p) => (
            <li key={p.code} className="flex items-center gap-3 p-3">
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
                          on ? `Delivering to ${p.code}` : `Stopped delivering to ${p.code}`,
                        ),
                    },
                  )
                }
              />
            </li>
          ))}
        </ul>
      )}
      {adding && <AddPincodeDialog onClose={() => setAdding(false)} />}
      {renaming && <RenameDialog pincode={renaming} onClose={() => setRenaming(null)} />}
      {pinning && <PinDialog pincode={pinning} onClose={() => setPinning(null)} />}
    </AdminPage>
  );
}

function AddPincodeDialog({ onClose }: { onClose: () => void }) {
  const create = useCreatePincode();
  const [code, setCode] = useState("");
  const [area, setArea] = useState("");
  const [toAll, setToAll] = useState("all");
  const [errors, setErrors] = useState<Errors>({});

  const submit = (event: FormEvent) => {
    event.preventDefault();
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
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add pincode</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4" noValidate>
          {errors.form && <Notice tone="error">{errors.form}</Notice>}
          <Field label="Pincode" error={errors.code}>
            <Input
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              autoFocus
            />
          </Field>
          <Field label="Area name" error={errors.area}>
            <Input
              maxLength={60}
              placeholder="Such as Fort"
              value={area}
              onChange={(e) => setArea(e.target.value)}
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
                  None for now (add it to products one by one)
                </Label>
              </div>
            </RadioGroup>
          </fieldset>
          <Button type="submit" size="lg" disabled={create.isPending}>
            {create.isPending ? "Adding…" : "Add pincode"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RenameDialog({ pincode, onClose }: { pincode: Pincode; onClose: () => void }) {
  const update = useUpdatePincode();
  const [area, setArea] = useState(pincode.area);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Rename {pincode.code}</DialogTitle>
          <DialogDescription>
            Customers see this name, such as "Delivering to Fort".
          </DialogDescription>
        </DialogHeader>
        <Field label="Area name">
          <Input maxLength={60} value={area} onChange={(e) => setArea(e.target.value)} autoFocus />
        </Field>
        <Button
          size="lg"
          disabled={update.isPending || area.trim().length < 2}
          onClick={() =>
            update.mutate({ code: pincode.code, area: area.trim() }, { onSuccess: onClose })
          }
        >
          Save
        </Button>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Pins an area on the map: roughly its middle. Customers' "Detect my location" picks the
 * nearest pinned area the shop delivers to.
 */
function PinDialog({ pincode, onClose }: { pincode: Pincode; onClose: () => void }) {
  const update = useUpdatePincode();
  const [pin, setPin] = useState<LatLng>(pincode.pin ?? env.mapCenter);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>
            Pin {pincode.area} ({pincode.code})
          </DialogTitle>
          <DialogDescription>
            Move the map until the pin is roughly in the middle of the area.
          </DialogDescription>
        </DialogHeader>
        <Suspense fallback={<div className="h-72 animate-pulse rounded-xl bg-muted" />}>
          <AddressMap value={pin} onChange={setPin} />
        </Suspense>
        <Button
          size="lg"
          disabled={update.isPending}
          onClick={() =>
            update.mutate(
              { code: pincode.code, pin },
              {
                onSuccess: () => {
                  toast.success(`${pincode.area} pinned on the map`);
                  onClose();
                },
              },
            )
          }
        >
          {update.isPending ? "Saving…" : "Save pin"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
