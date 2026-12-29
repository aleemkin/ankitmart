import 'package:ankitmart_api/ankitmart_api.dart';
import 'package:flutter/material.dart';

import '../../../core/text/format.dart';
import '../../../core/text/labels.dart';
import '../../../core/theme/app_colors.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/widgets/common.dart';
import '../../../core/widgets/info_row.dart';
import '../cart/bill.dart';
import '../cart/panel.dart';
import 'order_controller.dart';

/// What was ordered at the prices of that moment, and under it what it costs and how it's paid.
class OrderReceipt extends StatelessWidget {
  const OrderReceipt(this.order, {super.key});
  final Order order;

  @override
  Widget build(BuildContext context) {
    final items = order.items;
    final c = context.colors;
    return Panel(
      title: plural(items.fold(0, (sum, item) => sum + item.qty), 'item'),
      child: Column(
        spacing: 12,
        children: [
          for (final item in items)
            Row(
              spacing: 11,
              children: [
                Container(
                  width: 44,
                  height: 44,
                  padding: const EdgeInsets.all(4),
                  decoration: BoxDecoration(color: c.tile, borderRadius: BorderRadius.circular(11)),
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
                        style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700),
                      ),
                      Text(
                        '${item.variantLabel} · ${item.qty} × ${formatPaise(item.price)}',
                        style: TextStyle(fontSize: 12.5, color: c.ink3),
                      ),
                    ],
                  ),
                ),
                Text(
                  formatPaise(item.price * item.qty),
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                    fontFeatures: tabular,
                  ),
                ),
              ],
            ),
          const Divider(),
          Bill(
            amounts: order.amounts,
            children: [
              BillRow(
                paymentMethodLabel(order.payment.method),
                paymentStatusText(order.status, order.payment),
              ),
              if (order.payment.utr case final utr?) BillRow('UTR number', utr),
            ],
          ),
        ],
      ),
    );
  }
}

/// Today's date in India, such as "2026-12-19", or that of [at].
String indiaDay([DateTime? at]) => toIndia(at ?? DateTime.now()).toIso8601String().substring(0, 10);

/// It should have come on an earlier day.
bool isLate(Order order) =>
    isOpen(order.status) &&
    (order.delivery.slot?.date ?? indiaDay(order.createdAt)).compareTo(indiaDay()) < 0;

/// It should be here by now, on the day it's due. Slots have no end time; 3 hours after the start
/// most are over, but not all, so never call it late.
bool isOverdue(Order order, [DateTime? now]) {
  final slot = order.delivery.slot;
  if (slot == null || !isOpen(order.status) || isLate(order)) return false;
  final start = DateTime.parse('${slot.date}T${slot.startTime}:00+05:30');
  return (now ?? DateTime.now()).difference(start) >= const Duration(hours: 3);
}

/// When and where the order comes.
class OrderDeliveryPanel extends StatelessWidget {
  const OrderDeliveryPanel(this.order, {super.key});
  final Order order;

  @override
  Widget build(BuildContext context) {
    final slot = order.delivery.slot;
    final address = order.address;
    final late = isLate(order);
    return Panel(
      title: 'Delivery',
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: 12,
        children: [
          InfoRow(
            icon: slot == null ? Icons.bolt_rounded : Icons.schedule_rounded,
            title: slot == null ? 'Express delivery' : '${formatDay(slot.date)}, ${slot.label}',
            detail: late
                ? "This order is late. Please call the shop if you need to know when it's coming."
                : isOverdue(order)
                ? "Not here yet? Please call the shop to ask when it's coming."
                : slot == null && isOpen(order.status)
                ? 'As soon as possible'
                : null,
          ),
          InfoRow(
            icon: Icons.location_on_rounded,
            title: formatAddress(
              line1: address.line1,
              landmark: address.landmark,
              pincode: address.pincode,
            ),
          ),
          InfoRow(
            icon: Icons.person_rounded,
            title: address.name,
            detail: formatPhone(address.phone),
          ),
        ],
      ),
    );
  }
}
