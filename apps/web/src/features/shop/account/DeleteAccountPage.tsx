import { Trash2 } from "lucide-react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/confirm-dialog.tsx";
import { Page, PageHeader } from "@/components/page.tsx";
import { LoadError, Notice, PageSpinner, QueryState } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { OFFLINE } from "@/lib/api.ts";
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
            phone number, address or any reason you gave for cancelling. The pincode and any UTR
            stay with the order.
          </li>
          <li>You can sign up again later with the same number, as a new customer.</li>
        </ul>
        <p>
          You can delete your account once every order is delivered or cancelled, and no payment
          check or refund is waiting. See our{" "}
          <Link to="/privacy" className="font-semibold underline">
            privacy policy
          </Link>{" "}
          for details.
        </p>
      </section>
      {status === "checking" && <PageSpinner />}
      {status === "unreachable" && (
        <LoadError error={new Error(OFFLINE)} onRetry={() => void customerSession.refresh()} />
      )}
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

  if (!deletion.data) return <QueryState query={deletion} />;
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
    <ConfirmDialog
      trigger={
        <Button size="lg" variant="destructive">
          <Trash2 className="size-5" aria-hidden />
          Delete my account
        </Button>
      }
      title="Delete your account for good?"
      description="This can't be undone."
      keep="Keep my account"
      confirm="Delete account"
      onConfirm={async () => {
        await remove.mutateAsync();
        toast.success("Your account was deleted");
        navigate("/", { replace: true });
      }}
    />
  );
}
