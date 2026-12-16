import { randomUUID } from "node:crypto";
import { access, mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import type { ImageRef, ProductImage, UploadKind } from "#shared";
import { config, mediaDir } from "../../config.ts";
import { AppError, badRequest } from "../../lib/errors.ts";

interface Size {
  name: string;
  width: number;
  height: number;
  /** "contain" keeps the whole product photo; "cover" fills the frame, for banners. */
  fit: "contain" | "cover";
}

/** Every upload is resized to fixed sizes and saved as WebP, so pages load fast on phones. */
const SIZES: Record<UploadKind, Size[]> = {
  product: [
    { name: "sm", width: 320, height: 320, fit: "contain" },
    { name: "lg", width: 960, height: 960, fit: "contain" },
  ],
  category: [{ name: "md", width: 256, height: 256, fit: "contain" }],
  // Banners have a fixed aspect ratio. The 2:1 picture shows on every screen, up to 828px wide
  // on desktop, so it's kept at twice that for sharp high-resolution screens.
  banner_mobile: [{ name: "md", width: 1656, height: 828, fit: "cover" }],
  banner_desktop: [{ name: "md", width: 2400, height: 600, fit: "cover" }],
};

const TRANSPARENT = { r: 255, g: 255, b: 255, alpha: 0 };

/** Resizes and saves an uploaded image. Returns its id, such as "product/0b6c…". */
export async function saveImage(kind: UploadKind, buffer: Buffer): Promise<string> {
  const id = `${kind}/${randomUUID()}`;
  await mkdir(path.join(mediaDir, kind), { recursive: true });
  try {
    for (const size of SIZES[kind]) {
      await sharp(buffer)
        .rotate() // respect the phone camera's orientation
        .resize(size.width, size.height, { fit: size.fit, background: TRANSPARENT })
        .webp({ quality: 82 })
        .toFile(path.join(mediaDir, `${id}-${size.name}.webp`));
    }
  } catch {
    const message = "This image couldn't be read. Please try another one.";
    throw new AppError(400, "VALIDATION_FAILED", message, [{ path: "image", message }]);
  }
  return id;
}

const imageUrl = (id: string, size: string): string =>
  `${config.PUBLIC_API_URL}/media/${id}-${size}.webp`;

export const productImage = (id: string): ProductImage => ({
  id,
  sm: imageUrl(id, "sm"),
  lg: imageUrl(id, "lg"),
});

export const singleImage = (id: string): ImageRef => ({ id, url: imageUrl(id, "md") });

export const previewUrl = (kind: UploadKind, id: string): string =>
  imageUrl(id, kind === "product" ? "lg" : "md");

/** Refuses image ids of the wrong kind, or of images that were never uploaded. */
export async function assertImages(ids: string[], kind: UploadKind): Promise<void> {
  for (const id of ids) {
    const size = SIZES[kind][0];
    const exists =
      id.startsWith(`${kind}/`) &&
      size !== undefined &&
      (await access(path.join(mediaDir, `${id}-${size.name}.webp`)).then(
        () => true,
        () => false,
      ));
    if (!exists) throw badRequest("One of the images is missing. Please upload it again.");
  }
}
