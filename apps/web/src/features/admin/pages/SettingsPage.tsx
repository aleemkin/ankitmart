import { Store } from "lucide-react";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { type Settings, UpdateSettingsBody } from "#shared";
import { Field } from "@/components/field.tsx";
import { LoadError, Notice, PageSpinner } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { cn } from "@/lib/utils.ts";
import { apiErrors, type Errors, issuesOf } from "../form-errors.ts";
import { AdminPage, Panel, parseRupees, toRupees } from "../ui.tsx";
import { useAdminSettings, useSaveSettings } from "./queries.ts";

export function SettingsPage() {
  const query = useAdminSettings();
  if (query.isPending) return <PageSpinner />;
  if (query.isError) return <LoadError error={query.error} onRetry={() => void query.refetch()} />;
  return <SettingsForm settings={query.data} />;
}

function SettingsForm({ settings }: { settings: Settings }) {
  const save = useSaveSettings();
  const [values, setValues] = useState({
    shopName: settings.shopName,
    upiVpa: settings.upiVpa,
    codEnabled: settings.codEnabled,
    upiEnabled: settings.upiEnabled,
    expressEnabled: settings.expressEnabled,
    minOrderValue: toRupees(settings.minOrderValue),
    deliveryFee: toRupees(settings.deliveryFee),
    expressFee: toRupees(settings.expressFee),
  });
  const [errors, setErrors] = useState<Errors>({});
  const set = <K extends keyof typeof values>(key: K, value: (typeof values)[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  };

  // The shop switch saves at once: it's what the admin needs in a hurry.
  const toggleShop = (open: boolean) =>
    save.mutate(
      { storeOpen: open },
      { onSuccess: () => toast.success(open ? "The shop is open" : "The shop is closed") },
    );

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const money: Errors = {};
    const rupees = (key: "minOrderValue" | "deliveryFee" | "expressFee") => {
      const paise = parseRupees(values[key]);
      if (paise === null) money[key] = "Enter an amount in ₹, such as 20";
      return paise ?? 0;
    };
    const patch = {
      shopName: values.shopName,
      upiVpa: values.upiVpa.trim(),
      codEnabled: values.codEnabled,
      upiEnabled: values.upiEnabled,
      expressEnabled: values.expressEnabled,
      minOrderValue: rupees("minOrderValue"),
      deliveryFee: rupees("deliveryFee"),
      expressFee: rupees("expressFee"),
    };
    if (Object.keys(money).length) return setErrors(money);
    const parsed = UpdateSettingsBody.safeParse(patch);
    if (!parsed.success) return setErrors(issuesOf(parsed.error));
    save.mutate(parsed.data, {
      onSuccess: () => toast.success("Settings saved"),
      onError: (e) => setErrors(apiErrors(e)),
    });
  };

  return (
    <AdminPage title="Settings">
      <Panel className={cn(!settings.storeOpen && "border-warning-foreground/30 bg-warning")}>
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="store-open" className="flex items-start gap-3">
            <Store className="mt-0.5 size-6 shrink-0" aria-hidden />
            <span className="grid gap-0.5">
              <span className="text-lg font-semibold">
                {settings.storeOpen ? "The shop is open" : "The shop is closed"}
              </span>
              <span className="text-sm font-normal text-muted-foreground">
                {settings.storeOpen
                  ? "Customers can place orders."
                  : "Customers can browse and fill their cart, but can't order."}
              </span>
            </span>
          </Label>
          <Switch
            id="store-open"
            checked={settings.storeOpen}
            disabled={save.isPending}
            onCheckedChange={toggleShop}
            className="scale-125"
          />
        </div>
      </Panel>

      <form onSubmit={submit} className="grid gap-4" noValidate>
        {errors.form && <Notice tone="error">{errors.form}</Notice>}
        <Panel title="Payments">
          <div className="grid gap-4">
            <Toggle
              id="upi-enabled"
              label="UPI payment (pay now)"
              hint="Customers scan a QR code and send the UTR."
              checked={values.upiEnabled}
              onChange={(on) => set("upiEnabled", on)}
            />
            <Field
              label="Shop's UPI ID"
              hint="Payments go here, such as ankitmart@okaxis"
              error={errors.upiVpa}
            >
              <Input
                autoCapitalize="none"
                value={values.upiVpa}
                onChange={(e) => set("upiVpa", e.target.value)}
              />
            </Field>
            <Toggle
              id="cod-enabled"
              label="Pay on delivery"
              hint="Cash, or UPI scanned at the door."
              checked={values.codEnabled}
              onChange={(on) => set("codEnabled", on)}
            />
            {errors.codEnabled && (
              <p className="text-sm font-medium text-destructive">{errors.codEnabled}</p>
            )}
          </div>
        </Panel>

        <Panel title="Delivery">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Delivery fee (₹)" hint="0 means free" error={errors.deliveryFee}>
              <Input
                inputMode="decimal"
                value={values.deliveryFee}
                onChange={(e) => set("deliveryFee", e.target.value)}
              />
            </Field>
            <Field
              label="Minimum order (₹)"
              hint="Items total needed to order. 0 means none."
              error={errors.minOrderValue}
            >
              <Input
                inputMode="decimal"
                value={values.minOrderValue}
                onChange={(e) => set("minOrderValue", e.target.value)}
              />
            </Field>
            <div className="sm:col-span-2">
              <Toggle
                id="express-enabled"
                label="Express delivery"
                hint="As soon as possible, for an extra fee on top of the delivery fee."
                checked={values.expressEnabled}
                onChange={(on) => set("expressEnabled", on)}
              />
            </div>
            <Field label="Express fee (₹)" error={errors.expressFee}>
              <Input
                inputMode="decimal"
                value={values.expressFee}
                onChange={(e) => set("expressFee", e.target.value)}
              />
            </Field>
          </div>
        </Panel>

        <Panel title="Shop">
          <Field
            label="Shop name"
            hint="Shown in UPI apps when customers pay."
            error={errors.shopName}
          >
            <Input
              maxLength={60}
              value={values.shopName}
              onChange={(e) => set("shopName", e.target.value)}
            />
          </Field>
        </Panel>

        <Button type="submit" size="lg" className="justify-self-start" disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Save settings"}
        </Button>
      </form>
    </AdminPage>
  );
}

function Toggle({
  id,
  label,
  hint,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  checked: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <Label htmlFor={id} className="grid gap-0.5">
        <span className="text-base font-semibold">{label}</span>
        <span className="text-sm font-normal text-muted-foreground">{hint}</span>
      </Label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
