import { z } from "zod";
import { Id, IsoDateTime } from "./common.ts";
import { ImageId, ImageRef } from "./images.ts";

/** A picture in the home page carousel: one 2:1 image for every screen, not a link. */
export const Banner = z
  .object({
    id: Id,
    image: ImageRef,
    /** Read out by screen readers. */
    title: z.string().optional(),
    sortOrder: z.number().int(),
    isActive: z.boolean(),
    startsAt: IsoDateTime.optional(),
    endsAt: IsoDateTime.optional(),
  })
  .meta({ id: "Banner" });
export type Banner = z.infer<typeof Banner>;

export const BannerList = z.object({ items: z.array(Banner) }).meta({ id: "BannerList" });
export type BannerList = z.infer<typeof BannerList>;

export const BannerInput = z
  .object({
    imageId: ImageId,
    title: z.string().trim().max(80).optional(),
    sortOrder: z.number().int().default(0),
    isActive: z.boolean().default(true),
    startsAt: IsoDateTime.optional(),
    endsAt: IsoDateTime.optional(),
  })
  .meta({ id: "BannerInput" });
export type BannerInput = z.input<typeof BannerInput>;
