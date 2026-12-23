import { ImagePlus, Loader2, Star, Trash2 } from "lucide-react";
import { useId, useState } from "react";
import { toast } from "sonner";
import type { UploadKind } from "#shared";
import { Button } from "@/components/ui/button.tsx";
import { cn } from "@/lib/utils.ts";
import { useUpload } from "./queries.ts";

export interface UploadedImage {
  id: string;
  url: string;
}

const ACCEPT = "image/jpeg,image/png,image/webp";
/** The most photos the API takes for one product. */
const MAX_PHOTOS = 8;

/** One image, such as a category picture or a banner. */
export function SingleImageField({
  kind,
  value,
  onChange,
  label,
  hint,
  aspect = "aspect-square",
  error,
}: {
  kind: UploadKind;
  value: UploadedImage | null;
  onChange: (image: UploadedImage | null) => void;
  label: string;
  hint?: string;
  aspect?: string;
  error?: string | undefined;
}) {
  const upload = useUpload();
  const id = useId();
  return (
    <div className="grid gap-1.5">
      <span className="text-sm font-semibold" id={`${id}-label`}>
        {label}
      </span>
      <label
        className={cn(
          "relative flex cursor-pointer items-center justify-center overflow-hidden rounded-lg border-2 border-dashed bg-muted text-muted-foreground has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50",
          aspect,
          error && "border-destructive",
        )}
      >
        {upload.isPending ? (
          <Loader2 className="size-6 animate-spin" aria-hidden />
        ) : value ? (
          <img src={value.url} alt="" className="size-full bg-white object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-1 text-sm font-semibold">
            <ImagePlus className="size-6" aria-hidden />
            Choose image
          </span>
        )}
        <input
          type="file"
          accept={ACCEPT}
          className="sr-only"
          aria-labelledby={`${id}-label`}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) upload.mutate({ kind, file }, { onSuccess: (result) => onChange(result) });
          }}
        />
      </label>
      {value && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="justify-self-start text-destructive"
          onClick={() => onChange(null)}
        >
          Remove image
        </Button>
      )}
      {error ? (
        <p className="text-sm font-medium text-destructive">{error}</p>
      ) : (
        hint && <p className="text-sm text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}

/** A product's photos. The first one is the main photo shown in lists. */
export function ProductImagesField({
  value,
  onChange,
}: {
  value: UploadedImage[];
  /** Gets the change to make, not the result: photos can be moved or removed during an upload. */
  onChange: (change: (images: UploadedImage[]) => UploadedImage[]) => void;
}) {
  const upload = useUpload();
  const [pending, setPending] = useState(0);

  const add = async (chosen: File[]) => {
    const files = chosen.slice(0, MAX_PHOTOS - value.length - pending);
    if (files.length < chosen.length)
      toast(`A product can have ${MAX_PHOTOS} photos. The rest weren't added.`);
    setPending((n) => n + files.length);
    for (const file of files) {
      try {
        const image = await upload.mutateAsync({ kind: "product", file });
        onChange((images) => [...images, image].slice(0, MAX_PHOTOS));
      } catch {
        // The error was shown as a toast; the other photos still upload.
      }
      setPending((n) => n - 1);
    }
  };

  return (
    <div className="grid gap-1.5">
      <span className="text-sm font-semibold">Photos</span>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {value.map((image, index) => (
          <li
            key={image.id}
            className="group relative aspect-square overflow-hidden rounded-lg border bg-white"
          >
            <img src={image.url} alt="" className="size-full object-contain" />
            {index === 0 && (
              <span className="absolute top-1 left-1 rounded bg-primary px-1.5 text-xs font-bold text-primary-foreground">
                Main
              </span>
            )}
            <div className="absolute inset-x-1 bottom-1 flex justify-between">
              {index > 0 ? (
                <Button
                  type="button"
                  size="icon-xs"
                  variant="secondary"
                  aria-label={`Make photo ${index + 1} the main photo`}
                  onClick={() =>
                    onChange((images) => [image, ...images.filter((i) => i.id !== image.id)])
                  }
                >
                  <Star />
                </Button>
              ) : (
                <span />
              )}
              <Button
                type="button"
                size="icon-xs"
                variant="secondary"
                aria-label={`Remove photo ${index + 1}`}
                onClick={() => onChange((images) => images.filter((i) => i.id !== image.id))}
              >
                <Trash2 />
              </Button>
            </div>
          </li>
        ))}
        {pending > 0 && (
          <li className="flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border bg-muted text-sm font-semibold text-muted-foreground">
            <Loader2 className="size-6 animate-spin" aria-hidden />
            <span role="status">Uploading {pending}…</span>
          </li>
        )}
        {value.length + pending < MAX_PHOTOS && (
          <li>
            <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed bg-muted text-sm font-semibold text-muted-foreground has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50">
              <ImagePlus className="size-6" aria-hidden />
              Add photos
              <input
                type="file"
                accept={ACCEPT}
                multiple
                className="sr-only"
                onChange={(e) => {
                  const files = [...(e.target.files ?? [])];
                  e.target.value = "";
                  if (files.length) void add(files);
                }}
              />
            </label>
          </li>
        )}
      </ul>
      <p className="text-sm text-muted-foreground">
        Square photos on a plain background look best. Up to {MAX_PHOTOS}.
      </p>
    </div>
  );
}
