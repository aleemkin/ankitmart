import type { Order as OrderDto } from "#shared";
import { iso } from "../../lib/mongo.ts";
import { productImage } from "../media/media.service.ts";
import { fromGeoPoint } from "../users/address.model.ts";
import type { OrderDoc } from "./order.model.ts";

export function toOrder(o: OrderDoc): OrderDto {
  return {
    id: String(o._id),
    orderNo: o.orderNo,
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
    payment: { method: o.payment.method },
    createdAt: iso(o.createdAt),
  };
}
