import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { BANNER_SIZE, type ImageRef, type ProductImage, type UploadKind } from "#shared";
import { config } from "../../config.ts";
import { badRequest, invalidField } from "../../lib/errors.ts";
import { fileExists, putFile } from "../../lib/storage.ts";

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
  // One 2:1 banner picture for every screen. It shows up to 828px wide on desktop, so it's kept
  // at twice that for sharp high-resolution screens.
  banner: [{ name: "md", ...BANNER_SIZE, fit: "cover" }],
};

const TRANSPARENT = { r: 255, g: 255, b: 255, alpha: 0 };

const unreadable = () => {
  throw invalidField("image", "This image couldn't be read. Please try another one.");
};

/** Refuses a banner that would have to be enlarged. The website checks it too, before cropping. */
async function assertBannerSize(buffer: Buffer): Promise<void> {
  // As it's seen: a phone saves an upright photo lying down, with a note to turn it.
  const { width, height } = (await sharp(buffer).metadata().catch(unreadable)).autoOrient;
  if (width < BANNER_SIZE.width || height < BANNER_SIZE.height) {
    throw invalidField(
      "image",
      `This picture is ${width} × ${height} pixels. A banner needs at least ${BANNER_SIZE.width} × ${BANNER_SIZE.height}.`,
    );
  }
}

/** Resizes and saves an uploaded image. Returns its id, such as "product/0b6c…". */
export async function saveImage(kind: UploadKind, buffer: Buffer): Promise<string> {
  if (kind === "banner") await assertBannerSize(buffer);
  const id = `${kind}/${randomUUID()}`;
  for (const size of SIZES[kind]) {
    const webp = await sharp(buffer)
      .rotate() // respect the phone camera's orientation
      .resize(size.width, size.height, { fit: size.fit, background: TRANSPARENT })
      .webp({ quality: 82 })
      .toBuffer()
      .catch(unreadable);
    await putFile(fileKey(id, size.name), webp, "image/webp");
  }
  return id;
}

/** The file's name in MinIO, which is also its address under /media. */
const fileKey = (id: string, size: string): string => `${id}-${size}.webp`;

const imageUrl = (id: string, size: string): string =>
  `${config.PUBLIC_API_URL}/media/${fileKey(id, size)}`;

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
      id.startsWith(`${kind}/`) && size !== undefined && (await fileExists(fileKey(id, size.name)));
    if (!exists) throw badRequest("One of the images is missing. Please upload it again.");
  }
}
