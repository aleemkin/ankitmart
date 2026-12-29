import { randomInt } from "node:crypto";
import { type ClientSession, Types } from "mongoose";
import {
  type CartItemInput,
  type CartLine,
  type CartLineProblem,
  type CartQuote,
  type DeliveryChoice,
  type DeliveryType,
  MAX_ITEM_QTY,
  type PlaceOrderBody,
  type QuoteBlocker,
  type Settings,
} from "#shared";
import { AppError, conflict, invalidField, refused, unauthorized } from "../../lib/errors.ts";
import { inTransaction, isDuplicateKey } from "../../lib/mongo.ts";
import { istDate } from "../../lib/time.ts";
import { hiddenCategories } from "../categories/categories.service.ts";
import { productImage } from "../media/media.service.ts";
import { notifyAdmin } from "../notifications/notifications.service.ts";
import { isServed, pinTooFar } from "../pincodes/pincodes.service.ts";
import { Product, type ProductDoc } from "../products/product.model.ts";
import { getSettings } from "../settings/settings.service.ts";
import { findBookableSlot } from "../slots/slots.service.ts";
import { Address, fromGeoPoint } from "../users/address.model.ts";
import { User } from "../users/user.model.ts";
import { Order, type OrderDoc, type OrderItemDoc } from "./order.model.ts";

/** The same product size added twice counts as one line with both quantities. */
function mergeItems(items: CartItemInput[]): CartItemInput[] {
  const merged = new Map<string, CartItemInput>();
  for (const item of items) {
    const existing = merged.get(item.variantId);
    if (existing) existing.qty += item.qty;
    else merged.set(item.variantId, { ...item });
  }
  const lines = [...merged.values()];
  if (lines.some((line) => line.qty > MAX_ITEM_QTY)) {
    throw invalidField("items", `You can order up to ${MAX_ITEM_QTY} of one item`);
  }
  return lines;
}

/** Whether the product is in one of these categories. */
const isIn = (categories: Types.ObjectId[], product: ProductDoc) =>
  categories.some((id) => id.equals(product.categoryId));

// ── Cart ─────────────────────────────────────────────────────────────────────────────────────
/**
 * Real prices, stock and availability for a cart kept on the phone or in the browser, and
 * whether it can be ordered as it is. Called whenever the cart or checkout opens.
 */
export async function quoteCart(body: {
  pincode: string;
  items: CartItemInput[];
  deliveryType: DeliveryType;
}): Promise<CartQuote> {
  const [settings, served, hidden] = await Promise.all([
    getSettings(),
    isServed(body.pincode),
    hiddenCategories(),
  ]);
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
    if (!product.isActive || !variant.isActive || isIn(hidden, product)) problem = "unavailable";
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

  const hasProblems = lines.some((l) => l.problem);
  const blockers: QuoteBlocker[] = [];
  if (!settings.storeOpen) blockers.push("store_closed");
  if (!served) blockers.push("pincode_not_served");
  if (hasProblems) blockers.push("items_need_attention");
  if (isExpress && !settings.expressEnabled) blockers.push("express_unavailable");
  // Lines with a problem aren't in the subtotal, so what's missing is only known once they're fixed.
  if (!hasProblems && subtotal < settings.minOrderValue) blockers.push("below_min_order");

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

// ── Placing an order ─────────────────────────────────────────────────────────────────────────
const ORDER_NO_CHARS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // no 0/O or 1/I, easy to read out
const newOrderNo = () =>
  `AM-${Array.from({ length: 6 }, () => ORDER_NO_CHARS[randomInt(ORDER_NO_CHARS.length)]).join("")}`;

function checkPaymentMethod(settings: Settings, method: PlaceOrderBody["paymentMethod"]): void {
  if (method === "upi" && (!settings.upiEnabled || !settings.upiVpa)) {
    throw refused(
      "PAYMENT_METHOD_UNAVAILABLE",
      "UPI payment isn't available right now. Please choose pay on delivery.",
    );
  }
  if (method === "cod" && !settings.codEnabled) {
    throw refused(
      "PAYMENT_METHOD_UNAVAILABLE",
      "Pay on delivery isn't available right now. Please pay by UPI.",
    );
  }
}

async function resolveDelivery(
  choice: DeliveryChoice,
  settings: Settings,
): Promise<Pick<OrderDoc, "delivery" | "deliveryDate">> {
  if (choice.type === "express") {
    if (!settings.expressEnabled) {
      throw refused(
        "EXPRESS_UNAVAILABLE",
        "Express delivery isn't available right now. Please choose a delivery slot.",
      );
    }
    return { delivery: { type: "express" }, deliveryDate: istDate() };
  }

  const slot =
    choice.slotId && choice.date ? await findBookableSlot(choice.slotId, choice.date) : null;
  // The admin may have changed the slot's time while the customer was at checkout.
  const changed = choice.slotLabel !== undefined && choice.slotLabel !== slot?.label;
  if (!slot || !choice.date || changed) {
    throw refused(
      "SLOT_UNAVAILABLE",
      "This delivery slot can't be chosen any more. Please choose another one.",
    );
  }
  return {
    delivery: {
      type: "slot",
      slot: { date: choice.date, label: slot.label, startTime: slot.startTime },
    },
    deliveryDate: choice.date,
  };
}

/** Explains why an item couldn't be taken from stock. */
async function whyNotOrderable(
  item: CartItemInput,
  pincode: string,
  hidden: Types.ObjectId[],
  session: ClientSession,
): Promise<AppError> {
  const product: ProductDoc | null = await Product.findById(item.productId).session(session).lean();
  const variant = product?.variants.find((v) => String(v._id) === item.variantId);
  const name = product && variant ? `${product.name} (${variant.label})` : "An item in your cart";

  if (!product || !variant || !product.isActive || !variant.isActive || isIn(hidden, product)) {
    return refused(
      "ITEM_UNAVAILABLE",
      `${name} is no longer sold. Please remove it from your cart.`,
    );
  }
  if (!product.pincodes.includes(pincode)) {
    return refused(
      "ITEM_UNAVAILABLE",
      `${name} isn't delivered to this address. Please remove it.`,
    );
  }
  return refused(
    "OUT_OF_STOCK",
    variant.stock === 0
      ? `${name} is out of stock. Please remove it from your cart.`
      : `Only ${variant.stock} of ${name} left. Please reduce the quantity.`,
  );
}

/**
 * Places the order. All or nothing, in one transaction: every item's stock is taken only if
 * there is enough, prices come from the database (never from the client), and the order is
 * saved. If the total isn't the one the customer saw, the order is refused. If anything fails, no
 * stock is taken. The same idempotency key returns the same order, so a double tap or a retry
 * after a network error never orders twice.
 */
export async function placeOrder(userId: Types.ObjectId, body: PlaceOrderBody): Promise<OrderDoc> {
  const existing = await findByIdempotencyKey(body.idempotencyKey, userId);
  if (existing) return existing;

  const settings = await getSettings();
  if (!settings.storeOpen) {
    throw refused("STORE_CLOSED", "The shop is closed right now. Please try again later.");
  }
  checkPaymentMethod(settings, body.paymentMethod);

  const address = await Address.findOne({ _id: body.addressId, userId }).lean();
  if (!address) {
    throw new AppError(404, "NOT_FOUND", "This address was deleted. Please choose another one.");
  }
  if (!(await isServed(address.pincode))) {
    throw refused("PINCODE_NOT_SERVED", "We're not delivering to this address right now.");
  }
  // Saving an address checks this too, but the area may have got its pin after that.
  const distance = await pinTooFar(address.pincode, fromGeoPoint(address.location));
  if (distance) {
    throw refused(
      "PINCODE_NOT_SERVED",
      `This address's map pin is ${distance}. Edit the address in your account, or choose another. If your pin is right, please contact the shop.`,
    );
  }
  const { delivery, deliveryDate } = await resolveDelivery(body.delivery, settings);
  const items = mergeItems(body.items);

  for (let attempt = 1; ; attempt++) {
    try {
      const order = await inTransaction(async (session) => {
        // Writing to the account makes deleting it at the same moment wait for this order, or
        // this order fail, so no order is left with a customer who is gone.
        const account = await User.updateOne(
          { _id: userId },
          { $set: { updatedAt: new Date() } },
          { session },
        );
        if (account.matchedCount === 0) throw unauthorized();

        const hidden = await hiddenCategories(session);
        const orderItems: OrderItemDoc[] = [];
        for (const item of items) {
          // Takes the stock only if the item can be ordered and there is enough of it.
          // `$[v]` names the variant; a plain `$` could point at the matched pincode instead.
          const product = await Product.findOneAndUpdate(
            {
              _id: item.productId,
              isActive: true,
              pincodes: address.pincode,
              categoryId: { $nin: hidden },
              variants: {
                $elemMatch: { _id: item.variantId, isActive: true, stock: { $gte: item.qty } },
              },
            },
            { $inc: { "variants.$[v].stock": -item.qty } },
            {
              arrayFilters: [{ "v._id": new Types.ObjectId(item.variantId) }],
              returnDocument: "after",
              lean: true,
              session,
            },
          );
          const variant = product?.variants.find((v) => String(v._id) === item.variantId);
          if (!product || !variant) {
            throw await whyNotOrderable(item, address.pincode, hidden, session);
          }

          orderItems.push({
            productId: product._id,
            variantId: variant._id,
            name: product.name,
            variantLabel: variant.label,
            imageId: product.imageIds[0] ?? null,
            price: variant.price,
            mrp: variant.mrp,
            qty: item.qty,
          });
        }

        const subtotal = orderItems.reduce((sum, i) => sum + i.price * i.qty, 0);
        if (subtotal < settings.minOrderValue) {
          throw refused("BELOW_MIN_ORDER", "Add a few more items to reach the minimum order.");
        }
        const expressFee = delivery.type === "express" ? settings.expressFee : 0;
        const total = subtotal + settings.deliveryFee + expressFee;
        if (body.expectedTotal !== undefined && body.expectedTotal !== total) {
          throw refused(
            "CONFLICT",
            "Prices have changed. Please check the new total, then place your order.",
          );
        }
        const now = new Date();

        const [created] = await Order.create(
          [
            {
              orderNo: newOrderNo(),
              idempotencyKey: body.idempotencyKey,
              userId,
              items: orderItems,
              address: {
                name: address.name,
                phone: address.phone,
                line1: address.line1,
                ...(address.landmark && { landmark: address.landmark }),
                pincode: address.pincode,
                location: address.location,
              },
              pincode: address.pincode,
              deliveryDate,
              delivery,
              amounts: {
                subtotal,
                deliveryFee: settings.deliveryFee,
                expressFee,
                total,
              },
              payment: { method: body.paymentMethod, status: "pending" },
              status: "placed",
              statusHistory: [{ status: "placed", at: now, by: "customer" }],
            },
          ],
          { session },
        );
        if (!created) throw new Error("Order wasn't created");
        return created.toObject();
      });

      await notifyAdmin("new_order", order);
      return order;
    } catch (err) {
      // The same checkout was sent twice at the same moment: return the order that won. This one
      // may have failed on the key, or because the winner took the last units.
      const winner = await findByIdempotencyKey(body.idempotencyKey, userId);
      if (winner) return winner;
      // Two orders drew the same order number (very rare): draw again.
      if (isDuplicateKey(err, "orderNo") && attempt < 5) continue;
      throw err;
    }
  }
}

async function findByIdempotencyKey(
  idempotencyKey: string,
  userId: Types.ObjectId,
): Promise<OrderDoc | null> {
  const order = await Order.findOne({ idempotencyKey }).lean();
  if (order && !order.userId?.equals(userId)) {
    throw conflict("Please start checkout again");
  }
  return order;
}
