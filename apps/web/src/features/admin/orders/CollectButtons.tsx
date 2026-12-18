import { Banknote, Smartphone } from "lucide-react";
import type { CollectedVia } from "#shared";
import { Button } from "@/components/ui/button.tsx";
import { COLLECTED_VIA_LABEL } from "@/lib/labels.ts";

const WAYS = [
  { via: "cash", icon: Banknote },
  { via: "upi", icon: Smartphone },
] as const;

/** How the money was collected from the customer: cash, or UPI scanned at the door. */
export function CollectButtons({
  disabled,
  onChoose,
}: {
  disabled: boolean;
  onChoose: (via: CollectedVia) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {WAYS.map(({ via, icon: Icon }) => (
        <Button
          key={via}
          variant="outline"
          disabled={disabled}
          onClick={() => onChoose(via)}
          className="h-16 flex-col gap-1"
        >
          <Icon className="size-5" aria-hidden />
          {COLLECTED_VIA_LABEL[via]}
        </Button>
      ))}
    </div>
  );
}
