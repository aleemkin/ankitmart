import { ZoomIn, ZoomOut } from "lucide-react";
import { useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import type { Picture, Size } from "./picture.ts";

/**
 * Chooses which part of a big picture is used: drag to move it, pinch, scroll or slide to zoom.
 * The part always has the shape of `size` and at least its pixels, so it's never enlarged.
 */
export function CropDialog({
  picture,
  size,
  onDone,
  onClose,
}: {
  picture: Picture;
  size: Size;
  onDone: (area: Area) => void;
  onClose: () => void;
}) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const aspect = size.width / size.height;
  const maxZoom = Math.min(picture.width / size.width, picture.height / size.height);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        // It opens without growing, so the picture is measured at its real size.
        className="max-w-lg data-[state=open]:zoom-in-100"
        aria-describedby={undefined}
      >
        <DialogHeader>
          <DialogTitle>Crop picture</DialogTitle>
        </DialogHeader>
        <div
          className="relative w-full overflow-hidden rounded-lg bg-muted"
          style={{ aspectRatio: aspect }}
        >
          <Cropper
            image={picture.url}
            aspect={aspect}
            objectFit="cover"
            crop={crop}
            zoom={zoom}
            maxZoom={maxZoom}
            zoomSpeed={0.25}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropAreaChange={(_, pixels) => setArea(pixels)}
            cropperProps={{ "aria-label": "Move the picture with the arrow keys" }}
          />
        </div>
        {/* Below that there's nothing to notice. */}
        {maxZoom > 1.02 && (
          <div className="flex items-center gap-3 text-muted-foreground">
            <ZoomOut className="size-5 shrink-0" aria-hidden />
            <input
              type="range"
              aria-label="Zoom"
              min={1}
              max={maxZoom}
              step={(maxZoom - 1) / 100}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="h-8 min-w-0 flex-1 accent-primary"
            />
            <ZoomIn className="size-5 shrink-0" aria-hidden />
          </div>
        )}
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant="outline" size="lg" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" size="lg" disabled={!area} onClick={() => area && onDone(area)}>
            Use picture
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
