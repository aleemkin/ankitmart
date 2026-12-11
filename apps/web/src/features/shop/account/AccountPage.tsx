import { LogOut, Pencil } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { PersonName } from "#shared";
import { Field } from "@/components/field.tsx";
import { Page, PageHeader } from "@/components/page.tsx";
import { LoadError, PageSpinner } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { formatPhone } from "@/lib/format.ts";
import { useLogout, useMe } from "../queries.ts";
import { useUpdateName } from "./queries.ts";

export function AccountPage() {
  const me = useMe();
  const logout = useLogout();
  const navigate = useNavigate();

  if (me.isPending) return <PageSpinner />;
  if (me.isError) return <LoadError error={me.error} onRetry={() => void me.refetch()} />;

  return (
    <Page narrow className="grid gap-4">
      <PageHeader title="Account" />
      <section className="rounded-xl border bg-card p-4">
        <NameRow name={me.data.name} />
        <p className="tabular mt-1 text-muted-foreground">{formatPhone(me.data.phone)}</p>
      </section>

      <Button
        variant="outline"
        size="lg"
        disabled={logout.isPending}
        onClick={() =>
          logout.mutate(undefined, {
            onSettled: () => {
              toast.success("You're logged out");
              navigate("/", { replace: true });
            },
          })
        }
      >
        <LogOut className="size-5" aria-hidden />
        Log out
      </Button>
    </Page>
  );
}

function NameRow({ name }: { name: string }) {
  const update = useUpdateName();
  const [editing, setEditing] = useState(!name);
  const [value, setValue] = useState(name);
  const [error, setError] = useState<string>();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = PersonName.safeParse(value);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message);
    update.mutate(parsed.data, { onSuccess: () => setEditing(false) });
  };

  if (!editing) {
    return (
      <div className="flex items-center justify-between gap-2">
        <p className="text-lg font-semibold">{name}</p>
        <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
          <Pencil className="size-4" aria-hidden />
          Edit
        </Button>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="flex items-end gap-2" noValidate>
      <Field label="Your name" error={error} className="flex-1">
        <Input
          value={value}
          maxLength={60}
          autoComplete="name"
          onChange={(e) => {
            setValue(e.target.value);
            setError(undefined);
          }}
        />
      </Field>
      <Button type="submit" disabled={update.isPending}>
        Save
      </Button>
    </form>
  );
}
