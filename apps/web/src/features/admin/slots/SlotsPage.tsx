import { CalendarClock, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { type Slot, SlotInput } from "#shared";
import { Field } from "@/components/field.tsx";
import { EmptyState, Notice, QueryState } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { apiErrors, type Errors, issuesOf } from "../form/form-errors.ts";
import { useAdminSettings } from "../settings/queries.ts";
import { AdminPage, FormDialog, LIST } from "../ui.tsx";
import { useAdminSlots, useSaveSlot } from "./queries.ts";

export function SlotsPage() {
  const query = useAdminSlots();
  const settings = useAdminSettings();
  const save = useSaveSlot();
  const [editing, setEditing] = useState<Slot | "new" | null>(null);
  const items = query.data?.items ?? [];

  return (
    <AdminPage
      title="Delivery slots"
      subtitle="Customers pick one of today's slots that hasn't started yet, or one of tomorrow's."
      actions={
        <Button onClick={() => setEditing("new")}>
          <Plus className="size-5" aria-hidden />
          Add slot
        </Button>
      }
    >
      {query.data && settings.data && !items.some((s) => s.isActive) && (
        <Notice tone="warning">
          {settings.data.expressEnabled
            ? "No slot is on, so customers can only choose Express."
            : "Customers can't order right now: no delivery slot is on, and Express is off."}
        </Notice>
      )}
      <QueryState query={query}>
        {items.length === 0 ? (
          <EmptyState icon={CalendarClock} art="calendar" title="No delivery slots yet">
            Add slots such as "7–9 AM" and "5–7 PM".
          </EmptyState>
        ) : (
          <ul className={LIST}>
            {items.map(({ id, ...slot }) => (
              <li key={id} className="flex items-center gap-3 p-3">
                <button
                  type="button"
                  onClick={() => setEditing({ id, ...slot })}
                  className="min-w-0 flex-1 rounded-md text-left hover:underline"
                >
                  <span className="block font-semibold">{slot.label}</span>
                  <span className="tabular block text-sm text-muted-foreground">
                    Starts at {slot.startTime}
                  </span>
                </button>
                <Switch
                  aria-label={`Offer ${slot.label}`}
                  checked={slot.isActive}
                  disabled={save.isPending}
                  onCheckedChange={(isActive) =>
                    save.mutate(
                      { id, input: { ...slot, isActive } },
                      {
                        onSuccess: () =>
                          toast.success(
                            isActive
                              ? `Customers can pick ${slot.label}`
                              : `${slot.label} is off for new orders. Orders already placed still need delivering.`,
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
      {editing && (
        <SlotDialog
          slot={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </AdminPage>
  );
}

function SlotDialog({ slot, onClose }: { slot: Slot | undefined; onClose: () => void }) {
  const save = useSaveSlot({ quiet: true });
  const [label, setLabel] = useState(slot?.label ?? "");
  const [startTime, setStartTime] = useState(slot?.startTime ?? "");
  const [errors, setErrors] = useState<Errors>({});

  const submit = () => {
    const parsed = SlotInput.safeParse({ label, startTime, isActive: slot?.isActive ?? true });
    if (!parsed.success) return setErrors(issuesOf(parsed.error));
    save.mutate(
      { id: slot?.id, input: parsed.data },
      {
        onSuccess: () => {
          toast.success(slot ? "Slot saved" : "Slot added");
          onClose();
        },
        onError: (e) => setErrors(apiErrors(e)),
      },
    );
  };

  return (
    <FormDialog
      title={slot ? "Edit slot" : "Add slot"}
      description="Today's slot can't be picked once its start time has passed."
      error={errors.form}
      saving={save.isPending}
      onSubmit={submit}
      onClose={onClose}
      className="max-w-sm"
    >
      <Field label="Label" error={errors.label}>
        <Input
          maxLength={30}
          placeholder="5–7 PM"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          autoFocus
        />
      </Field>
      <Field label="Starts at" error={errors.startTime}>
        <Input
          type="time"
          className="w-36"
          value={startTime}
          onChange={(e) => setStartTime(e.target.value)}
        />
      </Field>
    </FormDialog>
  );
}
