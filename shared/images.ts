import { z } from "zod";

export const UploadKind = z
  .enum(["product", "category", "banner_mobile", "banner_desktop"])
  .meta({ id: "UploadKind" });
export type UploadKind = z.infer<typeof UploadKind>;

/** The id of an uploaded image, such as "product/0b6c…". Returned by `POST /admin/uploads`. */
export const ImageId = z
  .string()
  .regex(/^(product|category|banner_mobile|banner_desktop)\/[0-9a-f-]{36}$/, "Invalid image id");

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
