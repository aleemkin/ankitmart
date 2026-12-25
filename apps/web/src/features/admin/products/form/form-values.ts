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
}

export const emptyVariant: VariantRow = {
  label: "",
  mrp: "",
  price: "",
  isActive: true,
  stock: "0",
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
  };
}

/** What the form sends, and everything that is wrong with it, as [field, message]. */
export function checkValues(values: Values): { input: ProductInput; errors: [string, string][] } {
  const unreadable = new Map<string, string>();
  const variants = values.variants.map((row, i) => {
    const mrp = parseRupees(row.mrp);
    const price = parseRupees(row.price);
    const stock = Number(row.stock || "0");
    const badStock = !row.id && (!Number.isInteger(stock) || stock < 0);
    if (mrp === null) unreadable.set(`variants.${i}.mrp`, "Enter the MRP in ₹");
    if (price === null) unreadable.set(`variants.${i}.price`, "Enter the price in ₹");
    if (badStock) unreadable.set(`variants.${i}.stock`, "Enter a whole number");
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
