import { z } from "zod";

export const UploadKind = z.enum(["product", "category", "banner"]).meta({ id: "UploadKind" });
export type UploadKind = z.infer<typeof UploadKind>;

/** Banners are saved in exactly this size. A smaller picture is refused: enlarged, it'd be blurry. */
export const BANNER_SIZE = { width: 1656, height: 828 } as const;

/** The id of an uploaded image, such as "product/0b6c…". Returned by `POST /admin/uploads`. */
export const ImageId = z
  .string("Choose a picture")
  .regex(/^(product|category|banner)\/[0-9a-f-]{36}$/, "Invalid image id");

export const UploadResult = z.object({ id: z.string(), url: z.url() }).meta({ id: "UploadResult" });
export type UploadResult = z.infer<typeof UploadResult>;

/** An image in one size. */
export const ImageRef = z.object({ id: z.string(), url: z.url() }).meta({ id: "ImageRef" });
export type ImageRef = z.infer<typeof ImageRef>;

/** A product photo in a small size (lists, cart) and a large one (product page). */
export const ProductImage = z
  .object({ id: z.string(), sm: z.url(), lg: z.url() })
  .meta({ id: "ProductImage" });
export type ProductImage = z.infer<typeof ProductImage>;
