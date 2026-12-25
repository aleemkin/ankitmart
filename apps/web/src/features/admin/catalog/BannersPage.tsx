import { Image, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { type Banner, BannerInput } from "#shared";
import { Field } from "@/components/field.tsx";
import { EmptyState, QueryState } from "@/components/states.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { formatDate } from "@/lib/format.ts";
import { istToday } from "@/lib/time.ts";
import { DateInput } from "../DateInput.tsx";
import { apiErrors, type Errors, issuesOf } from "../form-errors.ts";
import { AdminPage, FormDialog, SwitchRow } from "../ui.tsx";
import { SingleImageField, type UploadedImage } from "./ImageField.tsx";
import { PositionField } from "./PositionField.tsx";
import { useAdminBanners, useSaveBanner, useUploading } from "./queries.ts";

export function BannersPage() {
  const query = useAdminBanners();
  const [editing, setEditing] = useState<Banner | "new" | null>(null);
  const items = query.data?.items ?? [];

  return (
    <AdminPage
      title="Banners"
      subtitle="The pictures at the top of the home page, in this order."
      actions={
        <Button onClick={() => setEditing("new")}>
          <Plus className="size-5" aria-hidden />
          Add banner
        </Button>
      }
    >
      <QueryState query={query}>
        {items.length === 0 ? (
          <EmptyState icon={Image} art="empty-box" title="No banners yet">
            Banners show offers and news on the home page.
          </EmptyState>
        ) : (
          <ul className="grid gap-3">
            {items.map((banner, index) => (
              <li key={banner.id}>
                <BannerCard
                  banner={banner}
                  position={index + 1}
                  onClick={() => setEditing(banner)}
                />
              </li>
            ))}
          </ul>
        )}
      </QueryState>
      {editing && (
        <BannerDialog
          banner={editing === "new" ? undefined : editing}
          banners={items}
          onClose={() => setEditing(null)}
        />
      )}
    </AdminPage>
  );
}

function BannerCard({
  banner: b,
  position,
  onClick,
}: {
  banner: Banner;
  position: number;
  onClick: () => void;
}) {
  const now = new Date().toISOString();
  const status = !b.isActive
    ? "Switched off"
    : b.endsAt && b.endsAt <= now
      ? "Ended"
      : b.startsAt && b.startsAt > now
        ? "Not started"
        : "Showing";
  const dates = [
    b.startsAt && `From ${formatDate(b.startsAt)}`,
    b.endsAt && `until ${formatDate(b.endsAt)}`,
  ].filter(Boolean);
  return (
    <button
      type="button"
      onClick={onClick}
      className="grid w-full gap-2 rounded-xl border bg-card p-3 text-left hover:border-primary/50 focus-ring"
    >
      <img
        src={b.image.url}
        alt=""
        className="aspect-[2/1] w-full rounded-lg bg-muted object-cover"
      />
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">Position {position}</span>
        <Badge variant={status === "Showing" ? "default" : "secondary"}>{status}</Badge>
        <span className="text-sm text-muted-foreground">{dates.join(" ")}</span>
      </div>
    </button>
  );
}

/** A date picked by the admin is a whole day in India time. */
const startOfDay = (date: string) =>
  date ? new Date(`${date}T00:00:00+05:30`).toISOString() : undefined;
const endOfDay = (date: string) =>
  date ? new Date(`${date}T23:59:59+05:30`).toISOString() : undefined;
const dayOf = (iso: string | undefined) => (iso ? istToday(new Date(iso)) : "");

/** A week after the banner starts, or after today if it has started already. */
const weekAfter = (from: string) => {
  const start = from > istToday() ? from : istToday();
  return istToday(new Date(Date.parse(`${start}T00:00:00+05:30`) + 7 * 86_400_000));
};

function BannerDialog({
  banner,
  banners,
  onClose,
}: {
  banner: Banner | undefined;
  banners: Banner[];
  onClose: () => void;
}) {
  const save = useSaveBanner();
  const uploading = useUploading();
  const [image, setImage] = useState<UploadedImage | null>(banner?.image ?? null);
  // A new banner goes last.
  const [sortOrder, setSortOrder] = useState(banner ? banners.indexOf(banner) : banners.length);
  const [isActive, setIsActive] = useState(banner?.isActive ?? true);
  const [from, setFrom] = useState(banner ? dayOf(banner.startsAt) : istToday());
  const [until, setUntil] = useState(dayOf(banner?.endsAt));
  const [errors, setErrors] = useState<Errors>({});

  const submit = () => {
    const parsed = BannerInput.safeParse({
      imageId: image?.id,
      sortOrder,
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
    <FormDialog
      title={banner ? "Edit banner" : "Add banner"}
      error={errors.form}
      saving={save.isPending}
      uploading={uploading}
      onSubmit={submit}
      onClose={onClose}
      className="max-w-lg"
    >
      <SingleImageField
        kind="banner"
        label="Picture"
        hint="Use a wide picture, twice as wide as it is high (1656 × 828 is best). The edges of any other shape are cut off."
        aspect="aspect-[2/1]"
        value={image}
        onChange={setImage}
        error={errors.imageId}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Show from" optional error={errors.startsAt}>
          <DateInput value={from} onChange={setFrom} empty="Right away" suggest={istToday()} />
        </Field>
        <Field label="Show until" optional error={errors.endsAt}>
          <DateInput
            value={until}
            onChange={setUntil}
            empty="No end date"
            suggest={weekAfter(from)}
          />
        </Field>
      </div>
      <PositionField
        value={sortOrder}
        count={banner ? banners.length : banners.length + 1}
        onChange={setSortOrder}
        error={errors.sortOrder}
      />
      <SwitchRow label="Show on the home page" checked={isActive} onChange={setIsActive} />
    </FormDialog>
  );
}
