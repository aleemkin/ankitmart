import { type AdminOrder, CUSTOMER_CANCELLABLE, type Order as OrderDto } from "#shared";
import { iso } from "../../lib/mongo.ts";
import { productImage } from "../media/media.service.ts";
import { fromGeoPoint } from "../users/address.model.ts";
import { User } from "../users/user.model.ts";
import type { OrderDoc } from "./order.model.ts";

export function toOrder(o: OrderDoc): OrderDto {
  const payment = o.payment;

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
      location: fromGeoPoint(o.address.location),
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
      ...(payment.collectedVia && { collectedVia: payment.collectedVia }),
    },
    statusHistory: o.statusHistory.map((change) => ({
      status: change.status,
      at: iso(change.at),
      ...(change.note && { note: change.note }),
    })),
    ...(o.cancelReason && { cancelReason: o.cancelReason }),
    canCancel: CUSTOMER_CANCELLABLE.includes(o.status),
    createdAt: iso(o.createdAt),
  };
}

/** Orders with who placed them, for the admin. Looks up all their customers at once. */
export async function toAdminOrders(orders: OrderDoc[]): Promise<AdminOrder[]> {
  const userIds = [...new Set(orders.map((o) => String(o.userId)))];
  const users = await User.find({ _id: { $in: userIds } }, { name: 1, phone: 1 }).lean();
  const byId = new Map(users.map((u) => [String(u._id), u]));

  return orders.map((o) => {
    const user = byId.get(String(o.userId));
    return {
      ...toOrder(o),
      customer: {
        id: String(o.userId),
        name: user?.name || o.address.name,
        phone: user?.phone ?? o.address.phone,
      },
    };
  });
}

export async function toAdminOrder(order: OrderDoc): Promise<AdminOrder> {
  const [result] = await toAdminOrders([order]);
  if (!result) throw new Error("Order wasn't mapped");
  return result;
}
