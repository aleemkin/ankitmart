import type { Types } from "mongoose";
import { type Banner as BannerDto, type BannerInput, MAX_BANNERS } from "#shared";
import { invalidField, notFound } from "../../lib/errors.ts";
import { inTransaction, iso } from "../../lib/mongo.ts";
import { place } from "../../lib/position.ts";
import { assertImages, singleImage } from "../media/media.service.ts";
import { Banner, type BannerDoc } from "./banner.model.ts";

/** The order of the banners; those saved with the same position keep the order they were added in. */
const BANNER_ORDER = { sortOrder: 1, _id: 1 } as const;

export const toBanner = (b: BannerDoc): BannerDto => ({
  id: String(b._id),
  image: singleImage(b.imageId),
  sortOrder: b.sortOrder,
  isActive: b.isActive,
  startsAt: b.startsAt && iso(b.startsAt),
  endsAt: b.endsAt && iso(b.endsAt),
});

/** Active banners whose dates (if any) include now, in their order. */
export async function listBanners(): Promise<BannerDoc[]> {
  const now = new Date();
  return Banner.find({
    isActive: true,
    $and: [
      { $or: [{ startsAt: { $exists: false } }, { startsAt: null }, { startsAt: { $lte: now } }] },
      { $or: [{ endsAt: { $exists: false } }, { endsAt: null }, { endsAt: { $gt: now } }] },
    ],
  })
    .sort(BANNER_ORDER)
    .lean();
}

// ── Admin ─────────────────────────────────────────────────────────────────────────────────────

export async function listAllBanners(): Promise<BannerDoc[]> {
  return Banner.find().sort(BANNER_ORDER).lean();
}

/** Refuses to switch on (or bring back an ended) banner when the others take every place. */
function assertBannerPlace(input: BannerInput, others: BannerDoc[]): void {
  const now = new Date();
  const takesPlace = (b: { isActive?: boolean | undefined; endsAt?: Date | string | undefined }) =>
    b.isActive !== false && (!b.endsAt || new Date(b.endsAt) > now);
  if (takesPlace(input) && others.filter(takesPlace).length >= MAX_BANNERS) {
    throw invalidField(
      "isActive",
      `All ${MAX_BANNERS} places are taken. Switch a banner off to show this one.`,
    );
  }
}

export async function createBanner(input: BannerInput): Promise<BannerDoc> {
  await assertImages([input.imageId], "banner");
  return inTransaction(async (session) => {
    const list = await Banner.find().sort(BANNER_ORDER).session(session).lean();
    assertBannerPlace(input, list);
    const [created] = await Banner.create([input], { session });
    if (!created) throw new Error("Banner wasn't created");
    const sortOrder = await place(Banner, list, created._id, input.sortOrder, session);
    return { ...created.toObject(), sortOrder };
  });
}

export async function updateBanner(id: Types.ObjectId, input: BannerInput): Promise<BannerDoc> {
  await assertImages([input.imageId], "banner");
  return inTransaction(async (session) => {
    const list = await Banner.find().sort(BANNER_ORDER).session(session).lean();
    assertBannerPlace(
      input,
      list.filter((b) => !b._id.equals(id)),
    );
    // The whole banner is replaced, so a date cleared in the form is removed.
    const banner = await Banner.findOneAndReplace({ _id: id }, input, {
      returnDocument: "after",
      lean: true,
      session,
    });
    if (!banner) throw notFound("Banner");
    return { ...banner, sortOrder: await place(Banner, list, id, input.sortOrder, session) };
  });
}
