import type { ClientSession, Types } from "mongoose";
import type { Category as CategoryDto, CategoryInput } from "#shared";
import { conflict, invalidField, notFound } from "../../lib/errors.ts";
import { inTransaction, sameText, saveUnique, slugify, uniqueSlug } from "../../lib/mongo.ts";
import { place } from "../../lib/position.ts";
import { assertImages, singleImage } from "../media/media.service.ts";
import { Category, type CategoryDoc } from "./category.model.ts";

const CATEGORY_ORDER = { sortOrder: 1, name: 1 } as const;

export const toCategory = (c: CategoryDoc): CategoryDto => ({
  id: String(c._id),
  name: c.name,
  slug: c.slug,
  image: c.imageId ? singleImage(c.imageId) : null,
  sortOrder: c.sortOrder,
  isActive: c.isActive,
});

export async function listCategories(): Promise<CategoryDoc[]> {
  return Category.find({ isActive: true }).sort(CATEGORY_ORDER).lean();
}

/** The switched-off categories. Their products aren't sold, so no product has to be updated. */
export const hiddenCategories = (session: ClientSession | null = null): Promise<Types.ObjectId[]> =>
  Category.distinct("_id", { isActive: false }).session(session).exec();

// ── Admin ─────────────────────────────────────────────────────────────────────────────────────

export async function listAllCategories(): Promise<CategoryDoc[]> {
  return Category.find().sort(CATEGORY_ORDER).lean();
}

const slugTaken = () => conflict("This link name is already used by another category");

/** Two categories with one name would be two tiles that look the same on the home page. */
function checkName(name: string, others: CategoryDoc[]): void {
  const same = others.find((c) => sameText(name).test(c.name));
  if (!same) return;
  const hidden = same.isActive ? "" : " It's hidden.";
  throw invalidField("name", `You already have a category with this name.${hidden}`);
}

export async function createCategory(input: CategoryInput): Promise<CategoryDoc> {
  if (input.imageId) await assertImages([input.imageId], "category");
  const slug = input.slug ?? (await uniqueSlug(slugify(input.name), categorySlugTaken));
  return saveUnique(slugTaken(), () =>
    inTransaction(async (session) => {
      const list = await Category.find().sort(CATEGORY_ORDER).session(session).lean();
      checkName(input.name, list);
      const [created] = await Category.create(
        [{ ...input, slug, imageId: input.imageId ?? null }],
        { session },
      );
      if (!created) throw new Error("Category wasn't created");
      const sortOrder = await place(Category, list, created._id, input.sortOrder, session);
      return { ...created.toObject(), sortOrder };
    }),
  );
}

export async function updateCategory(
  id: Types.ObjectId,
  input: Partial<CategoryInput>,
): Promise<CategoryDoc> {
  if (input.imageId) await assertImages([input.imageId], "category");
  const { sortOrder: position, ...fields } = input;
  return saveUnique(slugTaken(), () =>
    inTransaction(async (session) => {
      const list = await Category.find().sort(CATEGORY_ORDER).session(session).lean();
      const saved = list.find((c) => c._id.equals(id));
      // Only a changed name: two that are the same already can still be edited and hidden.
      if (saved && fields.name && !sameText(fields.name).test(saved.name)) {
        checkName(fields.name, list);
      }
      const category = await Category.findByIdAndUpdate(
        id,
        { $set: fields },
        { returnDocument: "after", lean: true, session },
      );
      if (!category) throw notFound("Category");
      return { ...category, sortOrder: await place(Category, list, id, position, session) };
    }),
  );
}

const categorySlugTaken = async (slug: string) => Boolean(await Category.exists({ slug }));
