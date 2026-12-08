import {
  type AdminOrder,
  CUSTOMER_CANCELLABLE,
  type Order as OrderDto,
  type Settings,
} from "#shared";
import { iso } from "../../lib/mongo.ts";
import { productImage } from "../media/media.service.ts";
import { getSettings } from "../settings/settings.service.ts";
import { fromGeoPoint } from "../users/address.model.ts";
import { User } from "../users/user.model.ts";
import type { OrderDoc } from "./order.model.ts";

type ShopUpi = Pick<Settings, "shopName" | "upiVpa">;

/** The link a UPI app opens to pay this order, with the amount and order number filled in. */
function upiLink(shop: ShopUpi, orderNo: string, total: number): string {
  const params = new URLSearchParams({
    pa: shop.upiVpa,
    pn: shop.shopName,
    am: (total / 100).toFixed(2),
    cu: "INR",
    tn: `Order ${orderNo}`,
  });
  return `upi://pay?${params.toString()}`;
}

function toOrder(o: OrderDoc, shop: ShopUpi): OrderDto {
  const payment = o.payment;
  const awaitingUpi =
    payment.method === "upi" && payment.status === "pending" && o.status !== "cancelled";

  return {
    id: String(o._id),
    orderNo: o.orderNo,
    status: o.status,
    items: o.items.map((item) => ({
      productId: String(item.productId),
      variantId: String(item.variantId),
      name: item.name,
      variantLabel: item.variantLabel,
      image: item.imageId ? productImage(item.imageId).sm : null,
      price: item.price,
      mrp: item.mrp,
      qty: item.qty,
    })),
    address: {
      name: o.address.name,
      phone: o.address.phone,
      line1: o.address.line1,
      ...(o.address.landmark && { landmark: o.address.landmark }),
      pincode: o.address.pincode,
      location: o.address.location ? fromGeoPoint(o.address.location) : null,
    },
    delivery: {
      type: o.delivery.type,
      ...(o.delivery.slot && {
        slot: {
          date: o.delivery.slot.date,
          label: o.delivery.slot.label,
          startTime: o.delivery.slot.startTime,
        },
      }),
    },
    amounts: {
      subtotal: o.amounts.subtotal,
      deliveryFee: o.amounts.deliveryFee,
      expressFee: o.amounts.expressFee,
      total: o.amounts.total,
    },
    payment: {
      method: payment.method,
      status: payment.status,
      ...(payment.utr && { utr: payment.utr }),
      ...(payment.collectedVia && { collectedVia: payment.collectedVia }),
      ...(payment.refund?.status && {
        refund: {
          status: payment.refund.status,
          ...(payment.refund.doneAt && { doneAt: iso(payment.refund.doneAt) }),
          ...(payment.refund.note && { note: payment.refund.note }),
        },
      }),
    },
    statusHistory: o.statusHistory.map((change) => ({
      status: change.status,
      at: iso(change.at),
      ...(change.note && { note: change.note }),
    })),
    ...(o.cancelReason && { cancelReason: o.cancelReason }),
    canCancel: CUSTOMER_CANCELLABLE.includes(o.status),
    ...(awaitingUpi && shop.upiVpa && { upiLink: upiLink(shop, o.orderNo, o.amounts.total) }),
    createdAt: iso(o.createdAt),
  };
}

export async function toOrders(orders: OrderDoc[]): Promise<OrderDto[]> {
  const shop = await getSettings();
  return orders.map((o) => toOrder(o, shop));
}

/** Orders with who placed them, for the admin. Looks up all their customers at once. */
export async function toAdminOrders(orders: OrderDoc[]): Promise<AdminOrder[]> {
  const shop = await getSettings();
  const userIds = [...new Set(orders.flatMap((o) => (o.userId ? [String(o.userId)] : [])))];
  const users = await User.find({ _id: { $in: userIds } }, { name: 1, phone: 1 }).lean();
  const byId = new Map(users.map((u) => [String(u._id), u]));

  return orders.map((o) => {
    const user = o.userId ? byId.get(String(o.userId)) : undefined;
    return {
      ...toOrder(o, shop),
      customer: user
        ? { id: String(user._id), name: user.name || o.address.name, phone: user.phone }
        : { id: null, name: o.address.name, phone: o.address.phone },
    };
  });
}

export async function toAdminOrder(order: OrderDoc): Promise<AdminOrder> {
  const [result] = await toAdminOrders([order]);
  if (!result) throw new Error("Order wasn't mapped");
  return result;
}
