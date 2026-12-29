import { Bell, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { QueryState } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet.tsx";
import { formatDateTime } from "@/lib/format.ts";
import {
  useAdminNotifications,
  useDismissNotification,
  useRemoveNotifications,
} from "../queries.ts";

/** The bell: notices about new orders, UPI payments and cancellations, checked every 30 s. */
export function Notifications() {
  const notices = useAdminNotifications();
  const dismiss = useDismissNotification();
  const removeAll = useRemoveNotifications();
  const [open, setOpen] = useState(false);
  const seen = useRef<Set<string> | null>(null);
  const items = notices.data?.items ?? [];
  const newest = items[0];

  // A toast for each notice that arrives while the panel is open.
  useEffect(() => {
    if (!notices.data) return;
    const ids = new Set(notices.data.items.map((n) => n.id));
    if (seen.current) {
      for (const n of notices.data.items) if (!seen.current.has(n.id)) toast.info(n.message);
    }
    seen.current = ids;
  }, [notices.data]);

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="relative"
        aria-label={notices.data ? `Notices: ${items.length}` : "Notices"}
        onClick={() => setOpen(true)}
      >
        <Bell className="size-5" />
        {items.length > 0 && (
          <span className="tabular absolute top-1 right-1 min-w-5 rounded-full bg-primary px-1 text-center text-[11px] leading-5 font-bold text-primary-foreground">
            {items.length}
          </span>
        )}
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full gap-0 sm:max-w-sm">
          <SheetHeader className="border-b">
            <SheetTitle>Notices</SheetTitle>
          </SheetHeader>
          <QueryState query={notices}>
            {!newest ? (
              <p className="p-6 text-center text-muted-foreground">No new notices.</p>
            ) : (
              <>
                <ul className="flex-1 divide-y overflow-y-auto">
                  {items.map((n) => (
                    <li key={n.id} className="flex items-start gap-2 p-3">
                      <Link
                        to={`/admin/orders/${n.orderId}`}
                        onClick={() => setOpen(false)}
                        className="min-w-0 flex-1 rounded-md hover:underline"
                      >
                        <p className="font-semibold">{n.message}</p>
                        <p className="text-sm text-muted-foreground">
                          {formatDateTime(n.createdAt)}
                        </p>
                      </Link>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Dismiss"
                        onClick={() => dismiss.mutate(n.id)}
                      >
                        <X className="size-4" />
                      </Button>
                    </li>
                  ))}
                </ul>
                <div className="border-t p-3">
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => removeAll.mutate(newest.id)}
                  >
                    Remove all
                  </Button>
                </div>
              </>
            )}
          </QueryState>
        </SheetContent>
      </Sheet>
    </>
  );
}
