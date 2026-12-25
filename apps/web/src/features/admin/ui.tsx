import { ArrowLeft, Search } from "lucide-react";
import { type ComponentProps, type FormEvent, type ReactNode, useId } from "react";
import { Link } from "react-router";
import { Notice } from "@/components/states.tsx";
import { Button } from "@/components/ui/button.tsx";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { cn } from "@/lib/utils.ts";

/** An admin page: title, optional actions on the right, then the content. */
export function AdminPage({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto grid w-full max-w-4xl gap-4 p-4 lg:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold lg:text-2xl">{title}</h1>
          {subtitle && <div className="text-sm text-muted-foreground">{subtitle}</div>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  );
}

/** Back to the list a page was opened from. */
export function BackLink({ to, children }: { to: string; children: string }) {
  return (
    <Button variant="ghost" size="sm" asChild>
      <Link to={to}>
        <ArrowLeft className="size-4" aria-hidden />
        {children}
      </Link>
    </Button>
  );
}

/** The white box around a list, one row per item. */
export const LIST = "divide-y overflow-hidden rounded-xl border bg-card";

/** A form in a dialog, with its own Save button. `error` is for one that isn't about a field. */
export function FormDialog({
  title,
  description,
  error,
  saving,
  uploading = false,
  disabled = false,
  save = "Save",
  onSubmit,
  onClose,
  className = "max-w-md",
  children,
}: {
  title: string;
  description?: string;
  error?: string | undefined;
  saving: boolean;
  /** A picture is still uploading, so the form has to wait for it. */
  uploading?: boolean;
  /** There is nothing to save yet. */
  disabled?: boolean;
  save?: string;
  onSubmit: () => void;
  onClose: () => void;
  className?: string;
  children: ReactNode;
}) {
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit();
  };
  return (
    // Once it's being saved it can't be stopped, so the dialog can't be closed as if it were.
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent
        className={cn("max-h-[90dvh] overflow-y-auto", className)}
        {...(!description && { "aria-describedby": undefined })}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4" noValidate>
          {error && <Notice tone="error">{error}</Notice>}
          {children}
          <Button type="submit" size="lg" disabled={saving || uploading || disabled}>
            {saving ? "Saving…" : uploading ? "Uploading…" : save}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** An on/off setting: what it does on the left, the switch on the right. */
export function SwitchRow({
  label,
  hint,
  error,
  disabled,
  checked,
  onChange,
}: {
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  disabled?: boolean;
  checked: boolean;
  onChange: (on: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4">
      <Label htmlFor={id} className="grid gap-0.5">
        <span className="text-base font-semibold">{label}</span>
        {error ? (
          <span className="text-sm font-medium text-destructive">{error}</span>
        ) : (
          hint && <span className="text-sm font-normal text-muted-foreground">{hint}</span>
        )}
      </Label>
      <Switch id={id} checked={checked} disabled={disabled} onCheckedChange={onChange} />
    </div>
  );
}

/** A search box over a list, filtering it while typing. */
export function SearchInput({
  label,
  onChange,
  ...props
}: Omit<ComponentProps<"input">, "onChange"> & {
  label: string;
  onChange: (text: string) => void;
}) {
  return (
    <div className="relative">
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <Input
        type="search"
        aria-label={label}
        className="pl-10"
        onChange={(e) => onChange(e.target.value)}
        {...props}
      />
    </div>
  );
}

/** Rupees typed by the admin ↔ paise stored by the API. */
export const toRupees = (paise: number) => (paise / 100).toString();
export const parseRupees = (text: string): number | null => {
  // "₹1,200" and "1,20,000" are fine, but "49,50" and "49 50" stay errors: neither is ₹4,950.
  const typed = text.replace("₹", "").trim();
  if (!/^(\d+|\d{1,3}([, ]\d{2,3})*[, ]\d{3})?(\.\d*)?$/.test(typed)) return null;
  const clean = typed.replace(/[, ]/g, "");
  const value = Number(clean);
  return clean !== "" && Number.isFinite(value) && value >= 0 ? Math.round(value * 100) : null;
};
