import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import type { UploadKind } from "#shared";
import { config, mediaDir } from "../../config.ts";
import { AppError } from "../../lib/errors.ts";

interface Size {
  name: string;
  width: number;
  height: number;
}

/** Every upload is resized to fixed sizes and saved as WebP, so pages load fast on phones. */
const SIZES: Record<UploadKind, Size[]> = {
  product: [
    { name: "sm", width: 320, height: 320 },
    { name: "lg", width: 960, height: 960 },
  ],
  category: [{ name: "md", width: 256, height: 256 }],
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
        .resize(size.width, size.height, { fit: "contain", background: TRANSPARENT })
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

export const previewUrl = (kind: UploadKind, id: string): string =>
  imageUrl(id, kind === "product" ? "lg" : "md");
