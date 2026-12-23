import { CalendarHeart } from "lucide-react";
import { toast } from "sonner";
import { APP_THEMES, type AppTheme } from "#shared";
import { Panel } from "@/components/page.tsx";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group.tsx";
import { cn } from "@/lib/utils.ts";
import { useSaveSettings } from "./queries.ts";

/**
 * A small picture of each theme: its header's two colours and its price tag. They're the app's
 * colours (apps/mobile/lib/core/theme/festivals.dart), not the website's, so they aren't tokens.
 */
const LOOKS: Record<
  Exclude<AppTheme, "auto">,
  { name: string; from: string; to: string; tag: string }
> = {
  classic: { name: "Classic", from: "#1a5c3a", to: "#23754a", tag: "#f2b33d" },
  holi: { name: "Holi", from: "#74188a", to: "#b8125f", tag: "#2fd0cb" },
  eid: { name: "Eid", from: "#052c3b", to: "#0a5560", tag: "#e5c46f" },
  ganesh: { name: "Ganesh Chaturthi", from: "#93201a", to: "#bf430b", tag: "#ffb11f" },
  navratri: { name: "Navratri", from: "#2b1270", to: "#6a1b9a", tag: "#ff64a8" },
  diwali: { name: "Diwali", from: "#701631", to: "#220e3f", tag: "#ffc34d" },
  christmas: { name: "Christmas", from: "#08332a", to: "#0e5440", tag: "#c62838" },
  new_year: { name: "New Year", from: "#080f2b", to: "#14356b", tag: "#f0ce7a" },
};

/** What every customer's Android app looks like. Saved at once, like the shop switch. */
export function AppThemePanel({ theme }: { theme: AppTheme }) {
  const save = useSaveSettings();
  const shown = save.isPending ? (save.variables.appTheme ?? theme) : theme;
  const choose = (next: string) =>
    save.mutate(
      { appTheme: next as AppTheme },
      {
        onSuccess: () =>
          toast.success("App theme saved", {
            description: "Customers get it when they open the app.",
          }),
      },
    );

  return (
    <Panel title="App theme">
      <p className="mb-4 text-sm text-muted-foreground">
        The look of the Android app for all customers: its colours, opening screen and icon. Saved
        as soon as you choose it. Customers can't change it.
      </p>
      <RadioGroup
        aria-label="App theme"
        value={shown}
        onValueChange={choose}
        disabled={save.isPending}
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        {APP_THEMES.map((id) => (
          // biome-ignore lint/a11y/noLabelWithoutControl: the radio button is inside it
          <label
            key={id}
            className={cn(
              "flex cursor-pointer flex-col overflow-hidden rounded-xl border bg-card",
              id === "auto" && "col-span-2 sm:col-span-4",
              shown === id && "border-primary ring-1 ring-primary",
            )}
          >
            {id !== "auto" && (
              <span
                aria-hidden
                className="flex h-14 items-end justify-end p-2"
                style={{ background: `linear-gradient(90deg, ${LOOKS[id].from}, ${LOOKS[id].to})` }}
              >
                <span className="h-4 w-9 rounded-sm" style={{ background: LOOKS[id].tag }} />
              </span>
            )}
            <span className="flex flex-1 items-center gap-2.5 p-3">
              <RadioGroupItem value={id} />
              {id === "auto" ? (
                <span className="grid gap-0.5">
                  <span className="flex items-center gap-1.5 font-semibold">
                    <CalendarHeart className="size-4" aria-hidden />
                    Follow the festivals
                  </span>
                  <span className="text-sm text-muted-foreground">
                    Each festival's theme comes on a few days before it and goes off after it, by
                    itself.
                  </span>
                </span>
              ) : (
                <span className="text-sm font-medium">{LOOKS[id].name}</span>
              )}
            </span>
          </label>
        ))}
      </RadioGroup>
    </Panel>
  );
}
