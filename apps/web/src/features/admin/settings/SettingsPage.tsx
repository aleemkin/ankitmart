import { type FormEvent, type ReactNode, useState } from "react";
import { toast } from "sonner";
import { type Settings, UpdateSettingsBody } from "#shared";
import { Field } from "@/components/field.tsx";
import { Panel } from "@/components/page.tsx";
import { PhoneInput } from "@/components/phone-input.tsx";
import { Notice, QueryState, StaleNotice } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { apiErrors, type Errors, issuesOf, useErrors, useShowErrors } from "../form/form-errors.ts";
import { useUnsavedWarning } from "../form/unsaved.ts";
import { AdminPage, parseRupees, SwitchRow, toRupees } from "../ui.tsx";
import { AppThemePanel } from "./AppThemePanel.tsx";
import { useAdminSettings, useSaveSettings } from "./queries.ts";
import { ShopOpenPanel } from "./ShopOpenPanel.tsx";

export function SettingsPage() {
  const query = useAdminSettings({ fresh: true });
  if (!query.data) return <QueryState query={query} />;
  return <SettingsForm settings={query.data} notice={<StaleNotice query={query} />} />;
}

/** The settings typed in rupees and saved in paise. */
const MONEY = ["minOrderValue", "deliveryFee", "expressFee"] as const;

/** The settings the way the form shows them. */
const toValues = (settings: Settings) => ({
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
type Values = ReturnType<typeof toValues>;

function SettingsForm({ settings, notice }: { settings: Settings; notice: ReactNode }) {
  const save = useSaveSettings();
  // Only what was typed is kept here, so the other boxes follow when the settings load again.
  const [edits, setEdits] = useState<Partial<Values>>({});
  const saved = toValues(settings);
  const values = { ...saved, ...edits };
  const changed = (Object.keys(edits) as (keyof Values)[]).filter(
    (key) => values[key] !== saved[key],
  );
  useUnsavedWarning(changed.length > 0, save.isPending);
  const { errors, setErrors, clear } = useErrors();
  const showErrors = useShowErrors();
  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setEdits((now) => ({ ...now, [key]: value }));
    clear(key);
  };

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
        // They're in the settings now. What was typed during the saving stays.
        setEdits((now) =>
          Object.fromEntries(
            Object.entries(now).filter(([key, value]) => value !== values[key as keyof Values]),
          ),
        );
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

  const rupeesField = (key: (typeof MONEY)[number], label: string) => (
    <Field label={label} error={errors[key]}>
      <Input inputMode="decimal" value={values[key]} onChange={(e) => set(key, e.target.value)} />
    </Field>
  );

  return (
    <AdminPage title="Settings">
      {notice}
      <ShopOpenPanel settings={settings} />

      <AppThemePanel theme={settings.appTheme} />

      <p className="text-sm text-muted-foreground">
        Changes below apply after you tap Save settings.
      </p>
      <form onSubmit={submit} className="grid gap-4" noValidate>
        <Panel title="Shop">
          <div className="grid items-start gap-4 sm:grid-cols-2">
            <Field
              label="Shop name"
              hint={
                'Customers see it as "Sold by" and in their UPI app when they pay. The logo stays the same.'
              }
              error={errors.shopName}
            >
              <Input
                maxLength={60}
                value={values.shopName}
                onChange={(e) => set("shopName", e.target.value)}
              />
            </Field>
            <Field label="Phone number for customers" error={errors.shopPhone}>
              <PhoneInput value={values.shopPhone} onChange={(phone) => set("shopPhone", phone)} />
            </Field>
            {!values.shopPhone && (
              <Notice tone="warning" className="sm:col-span-2">
                Customers are told to call the shop, but there is no number yet. Add one so they can
                reach you.
              </Notice>
            )}
          </div>
        </Panel>

        <Panel title="Payments">
          <div className="grid gap-4">
            <SwitchRow
              label="UPI payment (pay now)"
              hint={
                values.upiEnabled ? undefined : "Orders already placed with UPI can still be paid."
              }
              checked={values.upiEnabled}
              onChange={(on) => set("upiEnabled", on)}
            />
            <Field
              label="Shop's UPI ID"
              hint={
                saved.upiVpa && changed.includes("upiVpa")
                  ? "Check every letter. Unpaid orders will use the new ID. Look for payments made before this in the old account."
                  : "Customers' money goes to this ID, so check every letter. Such as ankitmart@okaxis"
              }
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
            {rupeesField("deliveryFee", "Delivery fee (₹)")}
            {rupeesField("minOrderValue", "Minimum order (₹)")}
            <div className="sm:col-span-2">
              <SwitchRow
                label="Express delivery"
                hint="Customers can choose Express at any hour, also at night. Switch it off when you can't deliver any more today."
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
