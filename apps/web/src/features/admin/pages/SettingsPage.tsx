import { Store } from "lucide-react";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { type Settings, UpdateSettingsBody } from "#shared";
import { Field } from "@/components/field.tsx";
import { Panel } from "@/components/page.tsx";
import { PhoneInput } from "@/components/phone-input.tsx";
import { Notice, QueryState } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { cn } from "@/lib/utils.ts";
import { apiErrors, type Errors, issuesOf } from "../form-errors.ts";
import { AdminPage, parseRupees, SwitchRow, toRupees } from "../ui.tsx";
import { useAdminSettings, useSaveSettings } from "./queries.ts";

export function SettingsPage() {
  const query = useAdminSettings();
  if (!query.data) return <QueryState query={query} />;
  return <SettingsForm settings={query.data} />;
}

/** The settings typed in rupees and saved in paise. */
const MONEY = ["minOrderValue", "deliveryFee", "expressFee"] as const;

function SettingsForm({ settings }: { settings: Settings }) {
  const save = useSaveSettings({ quiet: true });
  const toggle = useSaveSettings();
  const [values, setValues] = useState({
    shopName: settings.shopName,
    shopPhone: settings.shopPhone,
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
    toggle.mutate(
      { storeOpen: open },
      { onSuccess: () => toast.success(open ? "The shop is open" : "The shop is closed") },
    );

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const money = Object.fromEntries(MONEY.map((key) => [key, parseRupees(values[key])]));
    const bad = MONEY.filter((key) => money[key] === null);
    if (bad.length > 0)
      return setErrors(
        Object.fromEntries(bad.map((key) => [key, "Enter an amount in ₹, such as 20"])),
      );
    const parsed = UpdateSettingsBody.safeParse({
      ...values,
      ...money,
      upiVpa: values.upiVpa.trim(),
    });
    if (!parsed.success) return setErrors(issuesOf(parsed.error));
    save.mutate(parsed.data, {
      onSuccess: () => toast.success("Settings saved"),
      onError: (e) => setErrors(apiErrors(e)),
    });
  };

  const rupeesField = (key: (typeof MONEY)[number], label: string, hint?: string) => (
    <Field label={label} {...(hint && { hint })} error={errors[key]}>
      <Input inputMode="decimal" value={values[key]} onChange={(e) => set(key, e.target.value)} />
    </Field>
  );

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
            disabled={toggle.isPending}
            onCheckedChange={toggleShop}
            className="scale-125"
          />
        </div>
      </Panel>

      <form onSubmit={submit} className="grid gap-4" noValidate>
        {errors.form && <Notice tone="error">{errors.form}</Notice>}
        <Panel title="Shop">
          <div className="grid gap-4 sm:grid-cols-2">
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
            <Field
              label="Phone number for customers"
              hint="Customers call it for help. Empty hides it."
              error={errors.shopPhone}
            >
              <PhoneInput value={values.shopPhone} onChange={(phone) => set("shopPhone", phone)} />
            </Field>
          </div>
        </Panel>

        <Panel title="Payments">
          <div className="grid gap-4">
            <SwitchRow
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
            <SwitchRow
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
            {rupeesField("deliveryFee", "Delivery fee (₹)", "0 means free")}
            {rupeesField(
              "minOrderValue",
              "Minimum order (₹)",
              "Items total needed to order. 0 means none.",
            )}
            <div className="sm:col-span-2">
              <SwitchRow
                label="Express delivery"
                hint="As soon as possible, for an extra fee on top of the delivery fee."
                checked={values.expressEnabled}
                onChange={(on) => set("expressEnabled", on)}
              />
            </div>
            {rupeesField("expressFee", "Express fee (₹)")}
          </div>
        </Panel>

        <Button type="submit" size="lg" className="justify-self-start" disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Save settings"}
        </Button>
      </form>
    </AdminPage>
  );
}
