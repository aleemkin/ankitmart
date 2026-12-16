import { CalendarClock, Plus } from "lucide-react";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { type Slot, SlotInput } from "#shared";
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
import { Switch } from "@/components/ui/switch.tsx";
import { apiErrors, type Errors, issuesOf } from "../form-errors.ts";
import { AdminPage } from "../ui.tsx";
import { useAdminSlots, useSaveSlot } from "./queries.ts";

export function SlotsPage() {
  const query = useAdminSlots();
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
      {query.isPending ? (
        <PageSpinner />
      ) : query.isError ? (
        <LoadError error={query.error} onRetry={() => void query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState icon={CalendarClock} art="calendar" title="No delivery slots yet">
          Add slots such as "7–9 AM" and "5–7 PM".
        </EmptyState>
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border bg-card">
          {items.map((slot) => (
            <li key={slot.id} className="flex items-center gap-3 p-3">
              <button
                type="button"
                onClick={() => setEditing(slot)}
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
                onCheckedChange={(on) =>
                  save.mutate({
                    id: slot.id,
                    input: { label: slot.label, startTime: slot.startTime, isActive: on },
                  })
                }
              />
            </li>
          ))}
        </ul>
      )}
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
  const save = useSaveSlot();
  const [label, setLabel] = useState(slot?.label ?? "");
  const [startTime, setStartTime] = useState(slot?.startTime ?? "");
  const [errors, setErrors] = useState<Errors>({});

  const submit = (event: FormEvent) => {
    event.preventDefault();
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
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{slot ? "Edit slot" : "Add slot"}</DialogTitle>
          <DialogDescription>
            Today's slot can't be picked once its start time has passed.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4" noValidate>
          {errors.form && <Notice tone="error">{errors.form}</Notice>}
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
          <Button type="submit" size="lg" disabled={save.isPending}>
            {save.isPending ? "Saving…" : "Save"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
