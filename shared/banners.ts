import { z } from "zod";
import { Id, IsoDateTime } from "./common.ts";
import { ImageId, ImageRef } from "./images.ts";

const BannerLinkType = z
  .enum(["none", "category", "product", "url"])
  .meta({ id: "BannerLinkType" });

const BannerLink = z
  .object({
    type: BannerLinkType,
    /** A category slug, a product slug, or a full URL, depending on the type. */
    value: z.string().max(300).optional(),
  })
  .meta({ id: "BannerLink" });

export const Banner = z
  .object({
    id: Id,
    image: z.object({ mobile: ImageRef, desktop: ImageRef }),
    title: z.string().optional(),
    link: BannerLink,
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
    mobileImageId: ImageId,
    desktopImageId: ImageId,
    title: z.string().trim().max(80).optional(),
    link: BannerLink.default({ type: "none" }),
    sortOrder: z.number().int().default(0),
    isActive: z.boolean().default(true),
    startsAt: IsoDateTime.optional(),
    endsAt: IsoDateTime.optional(),
  })
  .refine((b) => b.link.type === "none" || Boolean(b.link.value), {
    message: "Choose where the banner links to",
    path: ["link", "value"],
  })
  .meta({ id: "BannerInput" });
export type BannerInput = z.input<typeof BannerInput>;
