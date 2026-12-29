import { type AdminProduct, type Pincode, ProductInput } from "#shared";
import type { UploadedImage } from "../../form/ImageField.tsx";
import { parseRupees, toRupees } from "../../ui.tsx";

interface VariantRow {
  id?: string;
  label: string;
  mrp: string;
  price: string;
  isActive: boolean;
  /** Starting stock, for a new size only. */
  stock: string;
}

export interface Values {
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  isActive: boolean;
  pincodes: string[];
  images: UploadedImage[];
  variants: VariantRow[];
  /** Which state of the product the form was filled from. */
  revision?: number;
}

export const emptyVariant: VariantRow = {
  label: "",
  mrp: "",
  price: "",
  isActive: true,
  stock: "",
};

export function toValues(product: AdminProduct | undefined, pincodes: Pincode[]): Values {
  if (!product) {
    return {
      name: "",
      slug: "",
      description: "",
      categoryId: "",
      isActive: true,
      // A new product is sold everywhere, unless the admin unticks some. That includes pincodes
      // that are switched off, so it's there when they're switched on again.
      pincodes: pincodes.map((p) => p.code),
      images: [],
      variants: [{ ...emptyVariant }],
    };
  }
  return {
    name: product.name,
    slug: product.slug,
    description: product.description,
    categoryId: product.categoryId,
    isActive: product.isActive,
    pincodes: product.pincodes,
    images: product.images.map((i) => ({ id: i.id, url: i.sm })),
    variants: product.variants.map((v) => ({
      id: v.id,
      label: v.label,
      mrp: toRupees(v.mrp),
      price: toRupees(v.price),
      isActive: v.isActive,
      stock: "",
    })),
    revision: product.revision,
  };
}

/** What the form sends, and everything that is wrong with it, as [field, message]. */
export function checkValues(values: Values): { input: ProductInput; errors: [string, string][] } {
  const unreadable = new Map<string, string>();
  const variants = values.variants.map((row, i) => {
    const mrp = parseRupees(row.mrp);
    const price = parseRupees(row.price);
    const stock = Number(row.stock);
    const noStock = row.stock.trim() === "";
    const badStock = !row.id && (noStock || !Number.isInteger(stock) || stock < 0);
    if (mrp === null) unreadable.set(`variants.${i}.mrp`, "Enter the MRP in ₹");
    if (price === null) unreadable.set(`variants.${i}.price`, "Enter the price in ₹");
    if (badStock)
      unreadable.set(
        `variants.${i}.stock`,
        noStock ? "Enter how many you have, or 0" : "Enter a whole number",
      );
    return {
      ...(row.id && { id: row.id }),
      label: row.label,
      // The stand-ins for what can't be read never cause an error of their own.
      mrp: mrp ?? Number.MAX_SAFE_INTEGER,
      price: price ?? 1,
      isActive: row.isActive,
      ...(!row.id && { stock: badStock ? 0 : stock }),
    };
  });
  const input = {
    name: values.name,
    ...(values.slug.trim() && { slug: values.slug.trim() }),
    description: values.description,
    categoryId: values.categoryId,
    imageIds: values.images.map((i) => i.id),
    pincodes: values.pincodes,
    isActive: values.isActive,
    variants,
    ...(values.revision !== undefined && { revision: values.revision }),
  };
  const errors = [...unreadable];
  for (const issue of ProductInput.safeParse(input).error?.issues ?? []) {
    const path = issue.path.join(".") || "name";
    if (unreadable.has(path)) continue;
    const message = path === "categoryId" ? "Choose a category" : issue.message;
    errors.push([path === "imageIds" ? "images" : path, message]);
  }
  return { input, errors };
}

/** Whether the product is the way the form has it. */
export function isSaved(input: ProductInput, product: AdminProduct): boolean {
  const form = ProductInput.parse(input);
  const inForm = [
    [form.name, form.slug ?? product.slug, form.description, form.categoryId, form.isActive],
    form.imageIds,
    form.pincodes.toSorted(),
    // The form has no stock for a size that was there already.
    form.variants.map((v, i) => [
      [v.label, v.mrp, v.price, v.isActive],
      v.stock ?? product.variants[i]?.stock,
    ]),
  ];
  const inShop = [
    [product.name, product.slug, product.description, product.categoryId, product.isActive],
    product.images.map((image) => image.id),
    product.pincodes.toSorted(),
    product.variants.map((v) => [[v.label, v.mrp, v.price, v.isActive], v.stock]),
  ];
  return JSON.stringify(inForm) === JSON.stringify(inShop);
}
