import { ImagePlus, Loader2 } from "lucide-react";
import { useId } from "react";
import type { UploadKind } from "#shared";
import { Button } from "@/components/ui/button.tsx";
import { cn } from "@/lib/utils.ts";
import { useUpload } from "./queries.ts";

export interface UploadedImage {
  id: string;
  url: string;
}

const ACCEPT = "image/jpeg,image/png,image/webp";

/** One image, such as a category picture. */
export function SingleImageField({
  kind,
  value,
  onChange,
  label,
  error,
}: {
  kind: UploadKind;
  value: UploadedImage | null;
  onChange: (image: UploadedImage | null) => void;
  label: string;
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
          "relative flex aspect-square cursor-pointer items-center justify-center overflow-hidden rounded-lg border-2 border-dashed bg-muted text-muted-foreground has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50",
          error && "border-destructive",
        )}
      >
        {value ? (
          <img src={value.url} alt="" className="size-full bg-white object-cover" />
        ) : upload.isPending ? (
          <Loader2 className="size-6 animate-spin" aria-hidden />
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
      {error && <p className="text-sm font-medium text-destructive">{error}</p>}
    </div>
  );
}
