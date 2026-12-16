import { Image, Plus } from "lucide-react";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { type Banner, BannerInput } from "#shared";
import { Field } from "@/components/field.tsx";
import { EmptyState, LoadError, Notice, PageSpinner } from "@/components/states.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { formatDate } from "@/lib/format.ts";
import { istToday } from "@/lib/time.ts";
import { apiErrors, type Errors, issuesOf } from "../form-errors.ts";
import { AdminPage } from "../ui.tsx";
import { SingleImageField, type UploadedImage } from "./ImageField.tsx";
import { useAdminBanners, useAdminCategories, useSaveBanner } from "./queries.ts";

const LINK_LABEL = {
  none: "No link",
  category: "Category",
  product: "Product",
  url: "Website",
} as const;
type LinkType = keyof typeof LINK_LABEL;

export function BannersPage() {
  const query = useAdminBanners();
  const categories = useAdminCategories();
  const [editing, setEditing] = useState<Banner | "new" | null>(null);
  const items = query.data?.items ?? [];
  // A category link reads as the category's name, not its link name.
  const linkText = (link: Banner["link"]) =>
    link.type === "category"
      ? (categories.data?.items.find((c) => c.slug === link.value)?.name ?? link.value)
      : link.value;
  const now = new Date().toISOString();

  return (
    <AdminPage
      title="Banners"
      subtitle="The pictures at the top of the home page."
      actions={
        <Button onClick={() => setEditing("new")}>
          <Plus className="size-5" aria-hidden />
          Add banner
        </Button>
      }
    >
      {query.isPending ? (
        <PageSpinner />
      ) : query.isError ? (
        <LoadError error={query.error} onRetry={() => void query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState icon={Image} art="empty-box" title="No banners yet">
          Banners show offers and news on the home page.
        </EmptyState>
      ) : (
        <ul className="grid gap-3">
          {items.map((b) => {
            const live =
              b.isActive && (!b.startsAt || b.startsAt <= now) && (!b.endsAt || b.endsAt > now);
            return (
              <li key={b.id}>
                <button
                  type="button"
                  onClick={() => setEditing(b)}
                  className="grid w-full gap-2 rounded-xl border bg-card p-3 text-left hover:border-primary/50 focus-ring"
                >
                  <img
                    src={b.image.desktop.url}
                    alt=""
                    className="aspect-[4/1] w-full rounded-lg bg-muted object-cover"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{b.title || "Untitled banner"}</span>
                    <Badge variant={live ? "default" : "secondary"}>
                      {live ? "Showing" : "Not showing"}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      {LINK_LABEL[b.link.type]}
                      {b.link.value ? `: ${linkText(b.link)}` : ""}
                      {b.startsAt ? ` · from ${formatDate(b.startsAt)}` : ""}
                      {b.endsAt ? ` · until ${formatDate(b.endsAt)}` : ""}
                    </span>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {editing && (
        <BannerDialog
          banner={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </AdminPage>
  );
}

/** A date picked by the admin is a whole day in India time. */
const startOfDay = (date: string) =>
  date ? new Date(`${date}T00:00:00+05:30`).toISOString() : undefined;
const endOfDay = (date: string) =>
  date ? new Date(`${date}T23:59:59+05:30`).toISOString() : undefined;
const dayOf = (iso: string | undefined) => (iso ? istToday(new Date(iso)) : "");

function BannerDialog({ banner, onClose }: { banner: Banner | undefined; onClose: () => void }) {
  const save = useSaveBanner();
  const categories = useAdminCategories();
  const [mobile, setMobile] = useState<UploadedImage | null>(banner?.image.mobile ?? null);
  const [desktop, setDesktop] = useState<UploadedImage | null>(banner?.image.desktop ?? null);
  const [title, setTitle] = useState(banner?.title ?? "");
  const [linkType, setLinkType] = useState<LinkType>(banner?.link.type ?? "none");
  const [linkValue, setLinkValue] = useState(banner?.link.value ?? "");
  const [sortOrder, setSortOrder] = useState(String(banner?.sortOrder ?? 0));
  const [isActive, setIsActive] = useState(banner?.isActive ?? true);
  const [from, setFrom] = useState(dayOf(banner?.startsAt));
  const [until, setUntil] = useState(dayOf(banner?.endsAt));
  const [errors, setErrors] = useState<Errors>({});

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = BannerInput.safeParse({
      mobileImageId: mobile?.id,
      desktopImageId: desktop?.id,
      ...(title.trim() && { title: title.trim() }),
      link: linkType === "none" ? { type: "none" } : { type: linkType, value: linkValue.trim() },
      sortOrder: Number(sortOrder) || 0,
      isActive,
      ...(from && { startsAt: startOfDay(from) }),
      ...(until && { endsAt: endOfDay(until) }),
    });
    if (!parsed.success) return setErrors(issuesOf(parsed.error));
    save.mutate(
      { id: banner?.id, input: parsed.data },
      {
        onSuccess: () => {
          toast.success(banner ? "Banner saved" : "Banner added");
          onClose();
        },
        onError: (e) => setErrors(apiErrors(e)),
      },
    );
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{banner ? "Edit banner" : "Add banner"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4" noValidate>
          {errors.form && <Notice tone="error">{errors.form}</Notice>}
          <SingleImageField
            kind="banner_desktop"
            label="Wide picture (computers)"
            hint="Shown 4:1, such as 2400 × 600"
            aspect="aspect-[4/1]"
            value={desktop}
            onChange={setDesktop}
            error={errors.desktopImageId}
          />
          <div className="w-2/3">
            <SingleImageField
              kind="banner_mobile"
              label="Phone picture"
              hint="Shown 2:1 on every screen, such as 1656 × 828"
              aspect="aspect-[2/1]"
              value={mobile}
              onChange={setMobile}
              error={errors.mobileImageId}
            />
          </div>
          <Field label="Title" optional hint="Read out by screen readers." error={errors.title}>
            <Input maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label="Tapping it opens">
            <select
              value={linkType}
              onChange={(e) => {
                setLinkType(e.target.value as LinkType);
                setLinkValue("");
              }}
              className="h-11 rounded-lg border border-input bg-card px-3"
            >
              {(Object.keys(LINK_LABEL) as LinkType[]).map((t) => (
                <option key={t} value={t}>
                  {LINK_LABEL[t]}
                </option>
              ))}
            </select>
          </Field>
          {linkType === "category" && (
            <Field label="Category" error={errors["link.value"]}>
              <select
                value={linkValue}
                onChange={(e) => setLinkValue(e.target.value)}
                className="h-11 rounded-lg border border-input bg-card px-3"
              >
                <option value="">Choose a category</option>
                {categories.data?.items.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
          {linkType === "product" && (
            <Field
              label="Product link name"
              hint="From the product's page: ankitmart.in/p/link-name"
              error={errors["link.value"]}
            >
              <Input
                autoCapitalize="none"
                value={linkValue}
                onChange={(e) => setLinkValue(e.target.value)}
              />
            </Field>
          )}
          {linkType === "url" && (
            <Field label="Website address" error={errors["link.value"]}>
              <Input
                type="url"
                placeholder="https://"
                value={linkValue}
                onChange={(e) => setLinkValue(e.target.value)}
              />
            </Field>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Show from" optional error={errors.startsAt}>
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </Field>
            <Field label="Show until" optional error={errors.endsAt}>
              <Input type="date" value={until} onChange={(e) => setUntil(e.target.value)} />
            </Field>
          </div>
          <Field label="Position" hint="Lower numbers come first.">
            <Input
              inputMode="numeric"
              className="w-24"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value.replace(/[^\d-]/g, ""))}
            />
          </Field>
          <div className="flex items-center gap-3">
            <Switch id="banner-active" checked={isActive} onCheckedChange={setIsActive} />
            <Label htmlFor="banner-active">Show on the home page</Label>
          </div>
          <Button type="submit" size="lg" disabled={save.isPending}>
            {save.isPending ? "Saving…" : "Save"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
