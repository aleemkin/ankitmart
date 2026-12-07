import type {
  CartItemInput,
  CartLine,
  CartLineProblem,
  CartQuote,
  DeliveryType,
  QuoteBlocker,
} from "#shared";
import { Product } from "../catalog/catalog.models.ts";
import { isServed } from "../catalog/catalog.service.ts";
import { productImage } from "../media/media.service.ts";
import { getSettings } from "../settings/settings.service.ts";

/** The same product size added twice counts as one line with both quantities. */
function mergeItems(items: CartItemInput[]): CartItemInput[] {
  const merged = new Map<string, CartItemInput>();
  for (const item of items) {
    const existing = merged.get(item.variantId);
    if (existing) existing.qty += item.qty;
    else merged.set(item.variantId, { ...item });
  }
  return [...merged.values()];
}

/**
 * Real prices, stock and availability for a cart kept on the phone or in the browser, and
 * whether it can be ordered as it is. Called whenever the cart or checkout opens.
 */
export async function quoteCart(body: {
  pincode: string;
  items: CartItemInput[];
  deliveryType: DeliveryType;
}): Promise<CartQuote> {
  const [settings, served] = await Promise.all([getSettings(), isServed(body.pincode)]);
  const items = mergeItems(body.items);
  const products = await Product.find({
    _id: { $in: [...new Set(items.map((i) => i.productId))] },
  }).lean();
  const byId = new Map(products.map((p) => [String(p._id), p]));

  const lines: CartLine[] = items.map((item) => {
    const product = byId.get(item.productId);
    const variant = product?.variants.find((v) => String(v._id) === item.variantId);
    if (!product || !variant) {
      return {
        ...item,
        name: "This item is no longer sold",
        variantLabel: "",
        image: null,
        price: 0,
        mrp: 0,
        stock: 0,
        problem: "unavailable",
      };
    }

    let problem: CartLineProblem | null = null;
    if (!product.isActive || !variant.isActive) problem = "unavailable";
    else if (served && !product.pincodes.includes(body.pincode)) problem = "not_in_pincode";
    else if (variant.stock === 0) problem = "out_of_stock";
    else if (variant.stock < item.qty) problem = "not_enough_stock";

    const imageId = product.imageIds[0];
    return {
      ...item,
      name: product.name,
      variantLabel: variant.label,
      image: imageId ? productImage(imageId).sm : null,
      price: variant.price,
      mrp: variant.mrp,
      stock: variant.isActive ? variant.stock : 0,
      problem,
    };
  });

  const subtotal = lines.reduce((sum, l) => (l.problem ? sum : sum + l.price * l.qty), 0);
  const isExpress = body.deliveryType === "express";
  const deliveryFee = settings.deliveryFee;
  const expressFee = isExpress && settings.expressEnabled ? settings.expressFee : 0;

  const blockers: QuoteBlocker[] = [];
  if (!settings.storeOpen) blockers.push("store_closed");
  if (!served) blockers.push("pincode_not_served");
  if (lines.some((l) => l.problem)) blockers.push("items_need_attention");
  if (isExpress && !settings.expressEnabled) blockers.push("express_unavailable");
  if (subtotal < settings.minOrderValue) blockers.push("below_min_order");

  return {
    lines,
    subtotal,
    deliveryFee,
    expressFee,
    total: subtotal + deliveryFee + expressFee,
    minOrderValue: settings.minOrderValue,
    canOrder: blockers.length === 0,
    blockers,
  };
}
