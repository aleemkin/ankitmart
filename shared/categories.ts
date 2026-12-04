import { z } from "zod";
import { Id, Slug } from "./common.ts";
import { ImageId, ImageRef } from "./images.ts";

export const Category = z
  .object({
    id: Id,
    name: z.string(),
    slug: Slug,
    image: ImageRef.nullable(),
    sortOrder: z.number().int(),
    isActive: z.boolean(),
  })
  .meta({ id: "Category" });
export type Category = z.infer<typeof Category>;

export const CategoryList = z.object({ items: z.array(Category) }).meta({ id: "CategoryList" });
export type CategoryList = z.infer<typeof CategoryList>;

export const CategoryInput = z
  .object({
    name: z.string().trim().min(2, "Enter a name").max(40),
    slug: Slug.optional(),
    imageId: ImageId.nullable().optional(),
    sortOrder: z.number().int().default(0),
    isActive: z.boolean().default(true),
  })
  .meta({ id: "CategoryInput" });
export type CategoryInput = z.input<typeof CategoryInput>;
