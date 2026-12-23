import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../core/format.dart';
import '../../../core/labels.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/common.dart';
import '../cart/bill.dart';
import '../cart/panel.dart';
import 'order_controller.dart';

/// What was ordered, at the prices of that moment.
class OrderItems extends StatelessWidget {
  const OrderItems(this.items, {super.key});
  final List<OrderItem> items;

  @override
  Widget build(BuildContext context) => Panel(
    title: 'Items (${items.fold(0, (sum, item) => sum + item.qty)})',
    child: Column(
      spacing: 14,
      children: [
        for (final item in items)
          Row(
            spacing: 12,
            children: [
              Container(
                width: 54,
                height: 54,
                padding: const EdgeInsets.all(5),
                decoration: BoxDecoration(
                  color: context.colors.tile,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: NetImage(item.image),
              ),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      item.name,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    Text(
                      '${item.variantLabel} · ${item.qty} × ${formatPaise(item.price)}',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ],
                ),
              ),
              Text(
                formatPaise(item.price * item.qty),
                style: const TextStyle(fontWeight: FontWeight.w700, fontFeatures: tabular),
              ),
            ],
          ),
      ],
    ),
  );
}

/// Today's date in India, such as "2026-12-19", or that of [at].
String indiaDay([DateTime? at]) => toIndia(at ?? DateTime.now()).toIso8601String().substring(0, 10);

/// It should have come on an earlier day.
bool isLate(Order order) =>
    isOpen(order.status) &&
    (order.delivery.slot?.date ?? indiaDay(order.createdAt)).compareTo(indiaDay()) < 0;

/// When and where the order comes.
class OrderDeliveryPanel extends StatelessWidget {
  const OrderDeliveryPanel(this.order, {super.key});
  final Order order;

  @override
  Widget build(BuildContext context) {
    final c = context.colors;
    final slot = order.delivery.slot;
    final address = order.address;
    final late = isLate(order);
    return Panel(
      title: 'Delivery',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: 6,
        children: [
          Row(
            spacing: 8,
            children: [
              Icon(
                slot == null ? Icons.bolt_rounded : Icons.schedule_rounded,
                size: 20,
                color: slot == null ? c.offer : c.primary,
              ),
              Expanded(
                child: Text(
                  slot == null ? 'Express delivery' : '${formatDay(slot.date)}, ${slot.label}',
                  style: const TextStyle(fontWeight: FontWeight.w700),
                ),
              ),
            ],
          ),
          if (late)
            const Text(
              "This order is late. Please call the shop if you need to know when it's coming.",
            )
          else if (slot == null && isOpen(order.status))
            const Text('As soon as possible'),
          Text(
            '${address.name} · ${formatPhone(address.phone)}\n'
            '${formatAddress(line1: address.line1, landmark: address.landmark, pincode: address.pincode)}',
            style: TextStyle(color: c.ink2, height: 1.45),
          ),
        ],
      ),
    );
  }
}

/// What it costs, and how and whether it was paid.
class OrderBill extends StatelessWidget {
  const OrderBill(this.order, {super.key});
  final Order order;

  @override
  Widget build(BuildContext context) => Panel(
    title: 'Bill',
    child: Bill(
      amounts: order.amounts,
      children: [
        BillRow(
          paymentMethodLabel(order.payment.method),
          paymentStatusText(order.status, order.payment),
        ),
        if (order.payment.utr case final utr?) BillRow('UTR number', utr),
      ],
    ),
  );
}
