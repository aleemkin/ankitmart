import type { AdminProduct, Pincode } from "#shared";
import { toRupees } from "../../ui.tsx";
import type { UploadedImage } from "../ImageField.tsx";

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
