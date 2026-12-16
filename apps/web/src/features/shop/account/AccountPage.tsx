import {
  ChevronRight,
  Home,
  LogOut,
  MapPinPlus,
  Package,
  Pencil,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { type FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { PersonName } from "#shared";
import { Field } from "@/components/field.tsx";
import { Page, PageHeader } from "@/components/page.tsx";
import { EmptyState, LoadError, PageSpinner } from "@/components/states.tsx";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { formatPhone } from "@/lib/format.ts";
import { useLogout, useMe } from "../queries.ts";
import { useAddresses, useDeleteAddress, useUpdateName } from "./queries.ts";

export function AccountPage() {
  const me = useMe();
  const addresses = useAddresses();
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

      <section aria-labelledby="addresses" className="rounded-xl border bg-card p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="addresses" className="text-base font-semibold">
            Addresses
          </h2>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/account/addresses/new">
              <MapPinPlus className="size-4" aria-hidden />
              Add
            </Link>
          </Button>
        </div>
        {addresses.isPending ? (
          <PageSpinner />
        ) : addresses.isError ? (
          <LoadError error={addresses.error} onRetry={() => void addresses.refetch()} />
        ) : addresses.data.items.length === 0 ? (
          <EmptyState
            compact
            icon={MapPinPlus}
            art="location"
            title="No saved addresses yet"
            action={
              <Button variant="outline" asChild>
                <Link to="/account/addresses/new">Add an address</Link>
              </Button>
            }
          >
            Save your home or office once, and checkout takes a tap.
          </EmptyState>
        ) : (
          <ul className="divide-y">
            {addresses.data.items.map((address) => (
              <li key={address.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                <Home className="mt-1 size-4 shrink-0 text-primary" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 font-semibold">
                    {address.label}
                    {address.isDefault && <Badge variant="secondary">Default</Badge>}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {address.line1}
                    {address.landmark ? `, ${address.landmark}` : ""} – {address.pincode}
                  </p>
                </div>
                <Button variant="ghost" size="icon-sm" asChild>
                  <Link
                    to={`/account/addresses/${address.id}`}
                    aria-label={`Edit ${address.label}`}
                  >
                    <Pencil className="size-4" />
                  </Link>
                </Button>
                <DeleteAddress id={address.id} label={address.label} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <nav aria-label="More" className="overflow-hidden rounded-xl border bg-card">
        <MenuLink to="/orders" icon={Package} label="Your orders" />
        <MenuLink to="/privacy" icon={ShieldCheck} label="Privacy policy" />
      </nav>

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

      <div className="mt-4 border-t pt-4 text-center">
        <Link
          to="/account/delete"
          className="inline-flex min-h-10 items-center rounded px-2 text-sm font-semibold text-destructive underline-offset-4 hover:underline focus-ring"
        >
          Delete my account
        </Link>
      </div>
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

function DeleteAddress({ id, label }: { id: string; label: string }) {
  const remove = useDeleteAddress();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Delete ${label}`}>
          <Trash2 className="size-4" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this address?</AlertDialogTitle>
          <AlertDialogDescription>Past orders keep their address.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep it</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-white hover:bg-destructive/90"
            onClick={() => remove.mutate(id)}
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function MenuLink({ to, icon: Icon, label }: { to: string; icon: typeof Home; label: string }) {
  return (
    <Link
      to={to}
      className="flex min-h-14 items-center gap-3 border-b px-4 last:border-b-0 hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
    >
      <Icon className="size-5 text-primary" aria-hidden />
      <span className="flex-1 font-semibold">{label}</span>
      <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
    </Link>
  );
}
