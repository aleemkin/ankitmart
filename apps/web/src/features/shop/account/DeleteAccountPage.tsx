import { Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { Page, PageHeader } from "@/components/page.tsx";
import { LoadError, Notice, PageSpinner } from "@/components/states.tsx";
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
import { Button } from "@/components/ui/button.tsx";
import { customerSession } from "@/lib/session.ts";
import { useSessionStatus } from "@/lib/session-hooks.ts";
import { useDeleteAccount, useDeletionStatus } from "./queries.ts";

/**
 * ankitmart.in/account/delete: deleting an account from the website. It is also the deletion
 * link in the Play Store listing, so it works for visitors who aren't logged in yet.
 */
export function DeleteAccountPage() {
  const status = useSessionStatus(customerSession);
  return (
    <Page narrow className="grid gap-4">
      <PageHeader title="Delete your account" back="/account" />
      <section className="grid gap-3 rounded-xl border bg-card p-4 text-sm leading-6">
        <p>When you delete your AnkitMart account:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Your name, phone number, saved addresses and login are deleted straight away.</li>
          <li>
            Your past orders stay in the shop's records for accounts and tax, without your name,
            phone number or address.
          </li>
          <li>You can sign up again later with the same number, as a new customer.</li>
        </ul>
        <p>
          You can delete your account once every order is delivered or cancelled and no refund is
          waiting. See our{" "}
          <Link to="/privacy" className="font-semibold underline">
            privacy policy
          </Link>{" "}
          for details.
        </p>
      </section>
      {status === "checking" && <PageSpinner />}
      {status === "out" && (
        <Button size="lg" asChild>
          <Link to="/login?next=/account/delete">Log in to delete your account</Link>
        </Button>
      )}
      {status === "in" && <DeleteNow />}
    </Page>
  );
}

function DeleteNow() {
  const deletion = useDeletionStatus();
  const remove = useDeleteAccount();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  if (deletion.isPending) return <PageSpinner />;
  if (deletion.isError)
    return <LoadError error={deletion.error} onRetry={() => void deletion.refetch()} />;
  if (!deletion.data.allowed) {
    return (
      <Notice tone="warning">
        {deletion.data.reason}{" "}
        <Link to="/orders" className="font-semibold underline">
          See your orders
        </Link>
      </Notice>
    );
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button size="lg" variant="destructive">
          <Trash2 className="size-5" aria-hidden />
          Delete my account
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete your account for good?</AlertDialogTitle>
          <AlertDialogDescription>This can't be undone.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep my account</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-white hover:bg-destructive/90"
            disabled={remove.isPending}
            onClick={(event) => {
              event.preventDefault();
              remove.mutate(undefined, {
                onSuccess: () => {
                  setOpen(false);
                  toast.success("Your account was deleted");
                  navigate("/", { replace: true });
                },
                onError: () => setOpen(false),
              });
            }}
          >
            {remove.isPending ? "Deleting…" : "Delete account"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
