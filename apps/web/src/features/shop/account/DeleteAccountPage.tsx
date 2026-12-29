import { Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/confirm-dialog.tsx";
import { Page, PageHeader } from "@/components/page.tsx";
import { LoadError, Notice, PageSpinner, QueryState } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { OFFLINE, problemOf } from "@/lib/api.ts";
import { customerSession } from "@/lib/session.ts";
import { useSessionStatus } from "@/lib/session-hooks.ts";
import { endLogin } from "../auth/queries.ts";
import { CallShop } from "../CallShop.tsx";
import { useDeleteAccount, useDeletionStatus } from "./queries.ts";

/**
 * /account/delete: deleting an account from the website. It is also the deletion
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
            phone number, address or any reason you gave for cancelling. The pincode, any UTR and
            the shop's own notes about the order stay with it.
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
        <p>
          If your account is blocked, contact the shop first. We'll unblock it so that you can
          delete it.
        </p>
        <CallShop className="w-fit" />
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
  // A try got no answer, so the account may be gone already.
  const [unsure, setUnsure] = useState(false);

  const deleteAccount = async () => {
    if (unsure) {
      await deletion.refetch();
      // Logged out: most likely because the account is gone, but a login can also end by itself.
      if (customerSession.status === "out") {
        endLogin();
        toast.info(
          "You're logged out, so your account is probably deleted. To be sure, log in again: after a deletion, you start as a new customer.",
          { duration: 20_000 },
        );
        return;
      }
    }
    try {
      await remove.mutateAsync();
      toast.success("Your account was deleted");
    } catch (error) {
      const { status } = problemOf(error);
      if (status === 0 || status >= 500) setUnsure(true);
      throw error;
    }
  };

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
      description={
        unsure
          ? "We couldn't confirm it. Your account may already be deleted. Tap Delete account again to check."
          : "This can't be undone."
      }
      keep="Keep my account"
      confirm="Delete account"
      onConfirm={async () => {
        await deleteAccount();
        navigate("/", { replace: true });
      }}
    />
  );
}
