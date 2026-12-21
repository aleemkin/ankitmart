import { Phone } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { formatPhone } from "@/lib/format.ts";
import { useSettings } from "./queries.ts";

/** A button to call the shop. Shows nothing until the admin adds the number in Settings. */
export function CallShop({ className }: { className?: string }) {
  const phone = useSettings().data?.shopPhone;
  if (!phone) return null;
  return (
    <Button variant="outline" asChild className={className}>
      <a href={`tel:${phone}`}>
        <Phone className="size-4" aria-hidden />
        Call the shop: <span className="tabular">{formatPhone(phone)}</span>
      </a>
    </Button>
  );
}
