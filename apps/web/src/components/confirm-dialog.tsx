import { type ComponentProps, type MouseEvent, type ReactNode, useState } from "react";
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

/**
 * Asks before something that can't be undone. It stays open until `onConfirm` is done, and if that
 * fails too, so the customer can try again (the error itself shows as a toast).
 */
export function ConfirmDialog({
  trigger,
  title,
  description,
  children,
  keep = "Cancel",
  confirm,
  variant = "destructive",
  disabled,
  onConfirm,
}: {
  /** The button that opens it. */
  trigger: ReactNode;
  title: string;
  /** A line break starts a new paragraph. */
  description: string;
  /** Anything to fill in first, such as a reason. */
  children?: ReactNode;
  /** The button that changes nothing. */
  keep?: string;
  confirm: string;
  /** The look of the button that goes ahead. */
  variant?: ComponentProps<typeof AlertDialogAction>["variant"];
  disabled?: boolean;
  onConfirm: () => Promise<unknown>;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const run = async (event: MouseEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await onConfirm();
      setOpen(false);
    } catch {
      // Already shown as a toast.
    } finally {
      setBusy(false);
    }
  };

  return (
    // Once it's being sent it can't be stopped, so the dialog can't be closed as if it were.
    <AlertDialog open={open} onOpenChange={(next) => !busy && setOpen(next)}>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent className="max-h-[90dvh] overflow-y-auto">
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription className="grid gap-2">
            {description.split("\n").map((paragraph) => (
              <span key={paragraph}>{paragraph}</span>
            ))}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {children}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>{keep}</AlertDialogCancel>
          <AlertDialogAction
            variant={variant}
            disabled={disabled || busy}
            onClick={(event) => void run(event)}
          >
            {busy ? "Please wait…" : confirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
