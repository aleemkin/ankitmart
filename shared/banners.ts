import { z } from "zod";
import { Id, IsoDateTime, ListPosition } from "./common.ts";
import { ImageId, ImageRef } from "./images.ts";

/** How many banners can be on at once. One that has ended takes no place. */
export const MAX_BANNERS = 8;

/** A picture in the home page carousel: one 2:1 image for every screen, not a link. */
export const Banner = z
  .object({
    id: Id,
    image: ImageRef,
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
    sortOrder: ListPosition,
    isActive: z.boolean().default(true),
    startsAt: IsoDateTime.optional(),
    endsAt: IsoDateTime.optional(),
  })
  .refine((b) => !b.startsAt || !b.endsAt || Date.parse(b.startsAt) < Date.parse(b.endsAt), {
    message: "Choose a day on or after the first one",
    path: ["endsAt"],
  })
  .meta({ id: "BannerInput" });
export type BannerInput = z.input<typeof BannerInput>;
