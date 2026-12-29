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

/** The link a UPI app opens to pay this order, with the amount and order number filled in. */
function upiLink(shop: Settings, orderNo: string, total: number): string {
  const params = new URLSearchParams({
    pa: shop.upiVpa,
    pn: shop.shopName,
    am: (total / 100).toFixed(2),
    cu: "INR",
    tn: orderNo,
  });
  // UPI apps read a space as %20. Some show the "+" that URLSearchParams writes as it is.
  return `upi://pay?${params.toString().replaceAll("+", "%20")}`;
}

function mapOrder(o: OrderDoc, shop: Settings): OrderDto {
  const { method, status, utr, collectedVia, refund } = o.payment;
  const awaitingUpi = method === "upi" && status === "pending" && o.status !== "cancelled";

  return {
    id: String(o._id),
    orderNo: o.orderNo,
    status: o.status,
    items: o.items.map(({ imageId, ...item }) => ({
      ...item,
      productId: String(item.productId),
      variantId: String(item.variantId),
      image: imageId ? productImage(imageId).sm : null,
    })),
    address: {
      ...o.address,
      landmark: o.address.landmark || undefined,
      location: o.address.location ? fromGeoPoint(o.address.location) : null,
    },
    delivery: o.delivery,
    amounts: o.amounts,
    payment: {
      method,
      status,
      utr,
      collectedVia,
      refund: refund && { ...refund, doneAt: refund.doneAt && iso(refund.doneAt) },
    },
    statusHistory: o.statusHistory.map((change) => ({ ...change, at: iso(change.at) })),
    cancelReason: o.cancelReason,
    canCancel: CUSTOMER_CANCELLABLE.includes(o.status),
    upiLink: awaitingUpi && shop.upiVpa ? upiLink(shop, o.orderNo, o.amounts.total) : undefined,
    createdAt: iso(o.createdAt),
  };
}

export async function toOrders(orders: OrderDoc[]): Promise<OrderDto[]> {
  const shop = await getSettings();
  return orders.map((o) => mapOrder(o, shop));
}

export async function toOrder(order: OrderDoc): Promise<OrderDto> {
  return mapOrder(order, await getSettings());
}

/** Orders with who placed them, for the admin. Looks up all their customers at once. */
export async function toAdminOrders(orders: OrderDoc[]): Promise<AdminOrder[]> {
  const shop = await getSettings();
  const users = await User.find(
    { _id: { $in: orders.flatMap((o) => o.userId ?? []) } },
    { name: 1, phone: 1, isBlocked: 1 },
  ).lean();
  const byId = new Map(users.map((u) => [String(u._id), u]));

  return orders.map((o) => {
    const user = byId.get(String(o.userId));
    return {
      ...mapOrder(o, shop),
      customer: user
        ? {
            id: String(user._id),
            name: user.name || o.address.name,
            phone: user.phone,
            isBlocked: user.isBlocked,
          }
        : { id: null, name: o.address.name, phone: o.address.phone, isBlocked: false },
    };
  });
}

export async function toAdminOrder(order: OrderDoc): Promise<AdminOrder> {
  return (await toAdminOrders([order]))[0] as AdminOrder;
}
