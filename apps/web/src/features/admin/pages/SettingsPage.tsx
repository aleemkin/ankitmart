import { Store } from "lucide-react";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { type Settings, UpdateSettingsBody } from "#shared";
import { Field } from "@/components/field.tsx";
import { Panel } from "@/components/page.tsx";
import { PhoneInput } from "@/components/phone-input.tsx";
import { QueryState } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { cn } from "@/lib/utils.ts";
import { apiErrors, type Errors, issuesOf, useShowErrors } from "../form-errors.ts";
import { AdminPage, parseRupees, SwitchRow, toRupees } from "../ui.tsx";
import { useUnsavedWarning } from "../unsaved.ts";
import { AppThemePanel } from "./AppThemePanel.tsx";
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
  // What is saved, as far as this form knows.
  const [saved, setSaved] = useState(values);
  const changed = (Object.keys(values) as (keyof typeof values)[]).filter(
    (key) => values[key] !== saved[key],
  );
  useUnsavedWarning(changed.length > 0, save.isPending);
  const [errors, setErrors] = useState<Errors>({});
  const showErrors = useShowErrors();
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
    // Only what was changed, so a form opened a while ago doesn't undo a change made since.
    const patch: Record<string, unknown> = Object.fromEntries(
      changed.map((key) => [key, values[key]]),
    );
    if ("upiVpa" in patch) patch.upiVpa = values.upiVpa.trim();
    const bad: Errors = {};
    for (const key of MONEY) {
      if (!(key in patch)) continue;
      patch[key] = parseRupees(values[key]);
      if (patch[key] === null) bad[key] = "Enter an amount in ₹, such as 20";
    }
    const parsed = UpdateSettingsBody.safeParse(patch);
    if (!parsed.success) {
      setErrors({ ...issuesOf(parsed.error), ...bad });
      return showErrors();
    }
    setErrors({});
    save.mutate(parsed.data, {
      onSuccess: () => {
        setSaved(values);
        toast.success("Settings saved");
      },
      onError: (e) => {
        const { form, ...fields } = apiErrors(e);
        if (form) return toast.error(form);
        setErrors(fields);
        showErrors();
      },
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

      <AppThemePanel theme={settings.appTheme} />

      <p className="text-sm text-muted-foreground">
        Changes below apply after you tap Save settings.
      </p>
      <form onSubmit={submit} className="grid gap-4" noValidate>
        <Panel title="Shop">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Shop name"
              hint="Shown in UPI apps when customers pay, and as 'Sold by' on product pages."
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
              hint={
                values.shopPhone
                  ? "Customers call it for help."
                  : "Customers are told to call you, such as when a payment isn't found. Add a number so they can."
              }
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
              hint="Customers pay by QR code or UPI app and send the payment's 12-digit UTR number. You check each one in your bank app and mark it on the order."
              checked={values.upiEnabled}
              onChange={(on) => set("upiEnabled", on)}
            />
            <Field
              label="Shop's UPI ID"
              hint="Customers' money goes to this ID, so check every letter. Such as ankitmart@okaxis"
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
              <p data-error className="text-sm font-medium text-destructive">
                {errors.codEnabled}
              </p>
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
                hint="As soon as possible, for an extra fee on top of the delivery fee. Customers can choose it at any hour, so switch it off when you can't deliver right away."
                checked={values.expressEnabled}
                onChange={(on) => set("expressEnabled", on)}
              />
            </div>
            {rupeesField("expressFee", "Express fee (₹)", "0 means no extra fee")}
          </div>
        </Panel>

        <Button type="submit" size="lg" className="justify-self-start" disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Save settings"}
        </Button>
      </form>
    </AdminPage>
  );
}
